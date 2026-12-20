import type Stripe from "stripe"
import { getAdminConfig } from "@/lib/admin/store"
import { pagePath } from "@/lib/admin/types"
import { resolveAssets } from "@/lib/admin/templates"
import { resolveCreator } from "@/lib/page/profile-copy"
import { fromMinor } from "@/lib/pricing/currencies"
import { getStripe } from "@/lib/stripe/server"
import { PAYPAL_ORDER_ID, paypalPaidOrder, type PaypalSale } from "@/lib/paypal/server"
import { getMembersConfig } from "./config"
import { randomUUID } from "node:crypto"
import { CONTENT_BUCKET, getServiceSupabase } from "./db"
import { listDeliverableRows } from "./deliverables"
import { kvDelete, kvGet, kvList, kvSet } from "./kv"
import { DEFAULT_WELCOME, isPlan, PLANS, planFromOfferId, planRank, plansUpTo, type ContentItem, type FeedPost, type MemberStatus, type Plan, type Subscription, type SubscriptionContent } from "./types"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SIGNED_URL_SECONDS = 60 * 60

type EntitlementRow = {
  id: string
  account_id: string | null
  page_slug: string
  plan: string
  source_ref: string
  status: MemberStatus
  amount: number | null
  currency: string | null
  stripe_subscription_id: string | null
  created_at: string
  ends_at: string | null
  renews_at: string | null
  canceled_at: string | null
  upsell_offer: string | null
  buyer_email: string | null
  username: string | null
}

const ENTITLEMENT_KEY = "members:ent:"

async function allEntitlements() {
  return kvList<EntitlementRow>(ENTITLEMENT_KEY, 5000)
}

export type GrantInput = {
  sourceRef: string
  pageSlug: string
  plan: Plan
  accountId?: string | null
  amount?: number
  currency?: string
  createdAt?: string
  upsellOffer?: string | null
  email?: string
}

function validAccountId(value: string | undefined | null) {
  return value && UUID.test(value) ? value : null
}

export function grantFromSession(session: Stripe.Checkout.Session): GrantInput | null {
  const { deliveryProduct, offerId, accountId, upsellOffer } = session.metadata ?? {}
  if (!deliveryProduct || !offerId || session.payment_status !== "paid") return null
  const currency = (session.currency ?? "usd").toUpperCase()
  return {
    sourceRef: session.id,
    pageSlug: deliveryProduct,
    plan: planFromOfferId(offerId),
    accountId: validAccountId(accountId),
    amount: fromMinor(session.amount_total ?? 0, currency),
    currency,
    createdAt: new Date(session.created * 1000).toISOString(),
    upsellOffer: upsellOffer || null,
    email: session.customer_details?.email ?? undefined,
  }
}

export function grantFromIntent(intent: Stripe.PaymentIntent): GrantInput | null {
  const { deliveryProduct, offerId, source, flow, accountId } = intent.metadata ?? {}
  // Intents de checkouts hospedados já geram acesso pela sessão (cs_); só o checkout próprio gera por intent.
  if (source !== "inpriv" || flow !== "intent" || !deliveryProduct || !offerId || intent.status !== "succeeded") return null
  const currency = intent.currency.toUpperCase()
  return {
    sourceRef: intent.id,
    pageSlug: deliveryProduct,
    plan: planFromOfferId(offerId),
    accountId: validAccountId(accountId),
    amount: fromMinor(intent.amount_received || intent.amount, currency),
    currency,
    createdAt: new Date(intent.created * 1000).toISOString(),
    email: intent.metadata?.email || undefined,
  }
}

export function grantFromPaypal(sale: PaypalSale): GrantInput {
  return {
    sourceRef: sale.id,
    pageSlug: sale.deliveryProduct,
    plan: planFromOfferId(sale.offerId),
    amount: sale.amount,
    currency: sale.currency,
    createdAt: sale.createdAt,
    email: sale.email,
  }
}

/** Confere no gateway se o pagamento (checkout `cs_`, intent `pi_` ou pedido PayPal) foi mesmo concluído. */
export async function verifyPaidRef(ref: string): Promise<GrantInput | null> {
  try {
    if (PAYPAL_ORDER_ID.test(ref)) {
      const sale = await paypalPaidOrder(ref)
      return sale ? grantFromPaypal(sale) : null
    }
    if (/^cs_[A-Za-z0-9_]{10,200}$/.test(ref)) return grantFromSession(await getStripe().checkout.sessions.retrieve(ref))
    if (/^pi_[A-Za-z0-9_]{10,200}$/.test(ref)) return grantFromIntent(await getStripe().paymentIntents.retrieve(ref))
  } catch (error) {
    console.error("[members] verify payment failed", error instanceof Error ? error.message : "unknown")
  }
  return null
}

/** Cria o direito de acesso uma única vez por pagamento; se a compra ainda não tem dono, vincula à conta. */
export async function saveGrant(grant: GrantInput & { username?: string | null }) {
  const key = `${ENTITLEMENT_KEY}${grant.sourceRef}`
  const existing = await kvGet<EntitlementRow>(key)
  if (!existing) {
    await kvSet(key, {
      id: randomUUID(),
      account_id: grant.accountId ?? null,
      page_slug: grant.pageSlug,
      plan: grant.plan,
      source_ref: grant.sourceRef,
      status: "active",
      amount: grant.amount ?? null,
      currency: grant.currency ?? null,
      stripe_subscription_id: null,
      created_at: grant.createdAt ?? new Date().toISOString(),
      ends_at: null,
      renews_at: null,
      canceled_at: null,
      upsell_offer: grant.upsellOffer ?? null,
      buyer_email: grant.email ?? null,
      username: grant.username ?? null,
    } satisfies EntitlementRow)
    return
  }
  if (grant.accountId && !existing.account_id) {
    await kvSet(key, { ...existing, account_id: grant.accountId, username: grant.username ?? existing.username ?? null })
  }
}

export type ClaimResult = { ok: true; slug: string } | { ok: false; reason: "not_paid" | "taken" | "forbidden" }

/** Vincula uma compra paga à conta logada (usado na tela de entrega, logo após o pagamento). */
export async function claimRef(ref: string, accountId: string, username?: string | null): Promise<ClaimResult> {
  const grant = await verifyPaidRef(ref)
  if (!grant) return { ok: false, reason: "not_paid" }
  if (grant.accountId && grant.accountId !== accountId) return { ok: false, reason: "forbidden" }
  await saveGrant({ ...grant, accountId, username })
  const saved = await kvGet<EntitlementRow>(`${ENTITLEMENT_KEY}${ref}`)
  return saved?.account_id === accountId ? { ok: true, slug: grant.pageSlug } : { ok: false, reason: "taken" }
}

function isLive(row: Pick<EntitlementRow, "status" | "ends_at">, now = Date.now()) {
  if (row.status === "canceled") return false
  return !row.ends_at || Date.parse(row.ends_at) > now
}

async function pageInfo() {
  const [config, members] = await Promise.all([getAdminConfig(), getMembersConfig()])
  return new Map(
    config.pages.map((page) => {
      const creator = resolveCreator(page.slug, page.creator)
      const welcome = members.profiles[page.slug]?.welcome.trim() || DEFAULT_WELCOME
      return [page.slug, { name: creator.name, handle: creator.handle, avatar: resolveAssets(page).profileImage, path: pagePath(page), welcome }] as const
    }),
  )
}

function buildSubscription(slug: string, rows: EntitlementRow[], pages: Awaited<ReturnType<typeof pageInfo>>): Subscription {
  const live = rows.filter((row) => isLive(row))
  const pool = live.length ? live : rows
  const best = pool.reduce((top, row) => (planRank(row.plan as Plan) > planRank(top.plan as Plan) ? row : top))
  const info = pages.get(slug)
  const status: MemberStatus = live.length ? (live.every((row) => row.status === "canceling") ? "canceling" : "active") : "canceled"
  const renews = live.map((row) => row.renews_at).filter(Boolean).sort()[0] ?? null
  const ends = live.map((row) => row.ends_at).filter(Boolean).sort().at(-1) ?? null
  const latest = rows.reduce((top, row) => (row.created_at > top.created_at ? row : top))
  return {
    lastAmount: latest.amount,
    lastCurrency: latest.currency,
    lastPaidAt: latest.created_at,
    welcome: info?.welcome ?? DEFAULT_WELCOME,
    slug,
    modelName: info?.name ?? slug,
    modelHandle: info?.handle ?? "",
    modelAvatar: info?.avatar ?? "",
    plan: isPlan(best.plan) ? best.plan : "basic",
    status,
    since: rows.map((row) => row.created_at).sort()[0],
    renewsAt: renews,
    endsAt: ends,
    amount: best.amount,
    currency: best.currency,
    oneTime: rows.every((row) => !row.stripe_subscription_id),
    pagePath: info?.path ?? `/p/${slug}`,
  }
}

async function rowsFor(accountId: string, slug?: string) {
  const rows = await allEntitlements()
  return rows
    .filter((row) => row.account_id === accountId && (!slug || row.page_slug === slug))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export async function listSubscriptions(accountId: string): Promise<Subscription[]> {
  const [rows, pages] = await Promise.all([rowsFor(accountId), pageInfo()])
  const bySlug = new Map<string, EntitlementRow[]>()
  for (const row of rows) bySlug.set(row.page_slug, [...(bySlug.get(row.page_slug) ?? []), row])
  return [...bySlug.entries()]
    .map(([slug, group]) => buildSubscription(slug, group, pages))
    .sort((a, b) => Number(b.status !== "canceled") - Number(a.status !== "canceled") || b.since.localeCompare(a.since))
}

export async function getSubscriptionContent(accountId: string, slug: string): Promise<SubscriptionContent | null> {
  const [rows, pages] = await Promise.all([rowsFor(accountId, slug), pageInfo()])
  if (!rows.length) return null
  const subscription = buildSubscription(slug, rows, pages)
  const db = getServiceSupabase()

  const allowed = subscription.status === "canceled" ? [] : plansUpTo(subscription.plan)
  const all = (await listDeliverableRows(slug))
    .filter((item) => item.published)
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || a.position - b.position)
  const visible = all.filter((item) => allowed.includes(item.plan as Plan))
  const lockedCounts = new Map<Plan, number>()
  for (const item of all) {
    if (isPlan(item.plan) && !allowed.includes(item.plan)) lockedCounts.set(item.plan, (lockedCounts.get(item.plan) ?? 0) + 1)
  }

  // Links assinados e de curta duração: o arquivo só abre depois da checagem do plano acima.
  const signed = visible.length
    ? await db.storage.from(CONTENT_BUCKET).createSignedUrls(visible.map((item) => item.storage_path), SIGNED_URL_SECONDS)
    : { data: [] as { path: string | null; signedUrl: string }[] }
  const urlByPath = new Map((signed.data ?? []).map((entry) => [entry.path, entry.signedUrl]))

  const items: ContentItem[] = visible.flatMap((item) => {
    const url = urlByPath.get(item.storage_path)
    return url
      ? [
          {
            id: item.id,
            kind: item.kind === "video" ? "video" : "photo",
            section: item.section === "post" ? "post" : "media",
            title: item.title ?? "",
            description: item.description ?? "",
            collection: item.collection || "Geral",
            plan: item.plan as Plan,
            url,
            createdAt: item.created_at,
          } satisfies ContentItem,
        ]
      : []
  })

  return {
    subscription,
    items,
    locked: PLANS.filter((plan) => lockedCounts.has(plan)).map((plan) => ({ plan, count: lockedCounts.get(plan) ?? 0 })),
  }
}

/** Postagens de todas as modelos que o cliente assina e ainda tem acesso, da mais nova para a mais antiga. */
export async function getMemberFeed(accountId: string, limit = 40): Promise<FeedPost[]> {
  const [rows, pages] = await Promise.all([rowsFor(accountId), pageInfo()])
  const bySlug = new Map<string, EntitlementRow[]>()
  for (const row of rows) bySlug.set(row.page_slug, [...(bySlug.get(row.page_slug) ?? []), row])

  const allowedPlans = new Map<string, Plan[]>()
  for (const [slug, group] of bySlug) {
    const subscription = buildSubscription(slug, group, pages)
    if (subscription.status !== "canceled") allowedPlans.set(slug, plansUpTo(subscription.plan))
  }
  if (!allowedPlans.size) return []

  const db = getServiceSupabase()
  const posts = (await listDeliverableRows())
    .filter((item) => allowedPlans.has(item.page_slug) && item.section === "post" && item.published)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit * 3)

  const visible = posts.filter((item) => allowedPlans.get(item.page_slug)?.includes(item.plan as Plan)).slice(0, limit)
  if (!visible.length) return []
  const signed = await db.storage.from(CONTENT_BUCKET).createSignedUrls(visible.map((item) => item.storage_path), SIGNED_URL_SECONDS)
  const urlByPath = new Map((signed.data ?? []).map((entry) => [entry.path, entry.signedUrl]))

  return visible.flatMap((item) => {
    const url = urlByPath.get(item.storage_path)
    const info = pages.get(item.page_slug)
    if (!url) return []
    return [
      {
        id: item.id,
        slug: item.page_slug,
        modelName: info?.name ?? item.page_slug,
        modelHandle: info?.handle ?? "",
        modelAvatar: info?.avatar ?? "",
        kind: item.kind === "video" ? "video" : "photo",
        caption: item.description ?? "",
        url,
        createdAt: item.created_at,
      } satisfies FeedPost,
    ]
  })
}

export type CancelResult = { ok: true; status: MemberStatus; endsAt: string | null } | { ok: false; reason: "not_found" | "failed" }

/** Cancela o acesso. Assinaturas recorrentes vão até o fim do período já pago; compra única encerra na hora. */
export async function cancelSubscription(accountId: string, slug: string): Promise<CancelResult> {
  const rows = (await rowsFor(accountId, slug)).filter((row) => isLive(row))
  if (!rows.length) return { ok: false, reason: "not_found" }
  const now = new Date().toISOString()
  let latestEnd: string | null = null

  for (const row of rows) {
    const key = `${ENTITLEMENT_KEY}${row.source_ref}`
    if (row.stripe_subscription_id) {
      try {
        const subscription = await getStripe().subscriptions.update(row.stripe_subscription_id, { cancel_at_period_end: true })
        const periodEnd = subscription.items.data[0]?.current_period_end
        const endsAt = periodEnd ? new Date(periodEnd * 1000).toISOString() : now
        await kvSet(key, { ...row, status: "canceling", canceled_at: now, ends_at: endsAt })
        if (!latestEnd || endsAt > latestEnd) latestEnd = endsAt
      } catch (error) {
        console.error("[members] stripe cancel failed", error instanceof Error ? error.message : "unknown")
        return { ok: false, reason: "failed" }
      }
    } else {
      await kvSet(key, { ...row, status: "canceled", canceled_at: now, ends_at: now })
    }
  }
  return { ok: true, status: latestEnd ? "canceling" : "canceled", endsAt: latestEnd }
}

/** Qual plano o cliente já tem nessa página (para não oferecer upsell do que ele já possui). */
export async function ownedPlan(accountId: string, slug: string): Promise<Plan | null> {
  const live = (await rowsFor(accountId, slug)).filter((row) => isLive(row))
  if (!live.length) return null
  return live.reduce<Plan>((top, row) => (isPlan(row.plan) && planRank(row.plan) > planRank(top) ? row.plan : top), "basic")
}

export type AdminSubscriber = {
  id: string
  username: string
  pageSlug: string
  plan: string
  status: MemberStatus
  amount: number | null
  currency: string | null
  createdAt: string
  claimed: boolean
}

export async function listSubscribersForAdmin(limit = 200, pageSlug?: string): Promise<AdminSubscriber[]> {
  const rows = (await allEntitlements())
    .filter((row) => !pageSlug || row.page_slug === pageSlug)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit)
  return rows.map((row) => ({
    id: row.id,
    username: row.account_id ? (row.username || row.buyer_email || "—") : "",
    pageSlug: row.page_slug,
    plan: row.plan,
    status: isLive(row) ? row.status : "canceled",
    amount: row.amount,
    currency: row.currency,
    createdAt: row.created_at,
    claimed: Boolean(row.account_id),
  }))
}

// ---------- Contas no painel admin ----------

export type AdminAccountLink = {
  pageSlug: string
  modelName: string
  plan: string
  status: MemberStatus
  manual: boolean
  since: string
}

export type AdminAccount = {
  id: string
  username: string
  email: string | null
  createdAt: string
  links: AdminAccountLink[]
}

export type AdminAccountsResult = {
  accounts: AdminAccount[]
  pages: { slug: string; name: string; handle: string }[]
  /** false quando só foi possível listar contas que já têm compra (falta rodar scripts/admin-contas.sql). */
  complete: boolean
}

type RawAccount = { id: string; username: string; email: string | null; createdAt: string }

const MANUAL_PREFIX = "admin:"
const manualRef = (accountId: string, slug: string) => `${MANUAL_PREFIX}${accountId}:${slug}`

/** Lê todas as contas pelo banco. Devolve null quando a função do banco ainda não existe ou não reconhece o painel. */
async function fetchAccounts(adminToken: string): Promise<RawAccount[] | null> {
  const { data, error } = await getServiceSupabase().rpc("inpriv_admin_accounts", { p_admin_token: adminToken })
  if (error) {
    if (error.code === "PGRST202" || /could not find the function|schema cache/i.test(error.message)) return null
    throw error
  }
  return Array.isArray(data) ? (data as RawAccount[]) : null
}

function accountsFromEntitlements(rows: EntitlementRow[]): RawAccount[] {
  const byId = new Map<string, RawAccount>()
  for (const row of rows) {
    if (!row.account_id) continue
    const current = byId.get(row.account_id)
    if (!current) {
      byId.set(row.account_id, { id: row.account_id, username: row.username || row.buyer_email || "—", email: row.buyer_email, createdAt: row.created_at })
    } else if (row.created_at < current.createdAt) {
      current.createdAt = row.created_at
    }
  }
  return [...byId.values()]
}

export async function listAccountsForAdmin(adminToken: string): Promise<AdminAccountsResult> {
  const [entitlements, pages, raw] = await Promise.all([allEntitlements(), pageInfo(), fetchAccounts(adminToken)])
  const accounts = raw ?? accountsFromEntitlements(entitlements)

  const linksByAccount = new Map<string, Map<string, EntitlementRow[]>>()
  for (const row of entitlements) {
    if (!row.account_id) continue
    const bySlug = linksByAccount.get(row.account_id) ?? new Map<string, EntitlementRow[]>()
    bySlug.set(row.page_slug, [...(bySlug.get(row.page_slug) ?? []), row])
    linksByAccount.set(row.account_id, bySlug)
  }

  return {
    complete: raw !== null,
    pages: [...pages.entries()].map(([slug, info]) => ({ slug, name: info.name, handle: info.handle })),
    accounts: accounts.map((account) => ({
      ...account,
      links: [...(linksByAccount.get(account.id) ?? new Map<string, EntitlementRow[]>()).entries()].map(([slug, rows]) => {
        const subscription = buildSubscription(slug, rows, pages)
        return {
          pageSlug: slug,
          modelName: subscription.modelName,
          plan: subscription.plan,
          status: subscription.status,
          manual: rows.some((row) => row.source_ref.startsWith(MANUAL_PREFIX)),
          since: subscription.since,
        }
      }),
    })),
  }
}

export type LinkResult = { ok: true } | { ok: false; reason: "account_not_found" | "page_not_found" }

/** Dá acesso a uma modelo (página) para uma conta, sem pagamento. Repetir o pedido só troca o plano. */
export async function linkAccountToPage(adminToken: string, accountId: string, pageSlug: string, plan: Plan): Promise<LinkResult> {
  const [entitlements, pages, raw] = await Promise.all([allEntitlements(), pageInfo(), fetchAccounts(adminToken)])
  if (!pages.has(pageSlug)) return { ok: false, reason: "page_not_found" }
  const account = (raw ?? accountsFromEntitlements(entitlements)).find((item) => item.id === accountId)
  if (!account) return { ok: false, reason: "account_not_found" }

  const ref = manualRef(account.id, pageSlug)
  const existing = await kvGet<EntitlementRow>(`${ENTITLEMENT_KEY}${ref}`)
  await kvSet(`${ENTITLEMENT_KEY}${ref}`, {
    id: existing?.id ?? randomUUID(),
    account_id: account.id,
    page_slug: pageSlug,
    plan,
    source_ref: ref,
    status: "active",
    amount: null,
    currency: null,
    stripe_subscription_id: null,
    created_at: existing?.created_at ?? new Date().toISOString(),
    ends_at: null,
    renews_at: null,
    canceled_at: null,
    upsell_offer: null,
    buyer_email: account.email,
    username: account.username,
  } satisfies EntitlementRow)
  return { ok: true }
}

/**
 * Tira o acesso de uma conta a uma modelo. Acesso dado à mão é apagado; compra paga só perde o dono
 * (o cliente consegue vincular de novo pela tela de entrega), então o pagamento nunca some.
 */
export async function unlinkAccountFromPage(accountId: string, pageSlug: string) {
  const rows = (await allEntitlements()).filter((row) => row.account_id === accountId && row.page_slug === pageSlug)
  for (const row of rows) {
    const key = `${ENTITLEMENT_KEY}${row.source_ref}`
    if (row.source_ref.startsWith(MANUAL_PREFIX)) await kvDelete(key)
    else await kvSet(key, { ...row, account_id: null, username: null })
  }
  return rows.length
}
