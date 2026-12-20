import type Stripe from "stripe"
import { getAdminConfig } from "@/lib/admin/store"
import { pagePath } from "@/lib/admin/types"
import { resolveAssets } from "@/lib/admin/templates"
import { resolveCreator } from "@/lib/page/profile-copy"
import { fromMinor } from "@/lib/pricing/currencies"
import { getStripe } from "@/lib/stripe/server"
import { PAYPAL_ORDER_ID, paypalPaidOrder, type PaypalSale } from "@/lib/paypal/server"
import { getMembersConfig } from "./config"
import { CONTENT_BUCKET, getServiceSupabase } from "./db"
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
export async function saveGrant(grant: GrantInput) {
  const db = getServiceSupabase()
  const { error } = await db.from("member_entitlements").upsert(
    {
      source_ref: grant.sourceRef,
      page_slug: grant.pageSlug,
      plan: grant.plan,
      account_id: grant.accountId ?? null,
      amount: grant.amount ?? null,
      currency: grant.currency ?? null,
      upsell_offer: grant.upsellOffer ?? null,
      buyer_email: grant.email ?? null,
      created_at: grant.createdAt ?? new Date().toISOString(),
    },
    { onConflict: "source_ref", ignoreDuplicates: true },
  )
  if (error) throw error
  if (grant.accountId) {
    await db.from("member_entitlements").update({ account_id: grant.accountId }).eq("source_ref", grant.sourceRef).is("account_id", null)
  }
}

export type ClaimResult = { ok: true; slug: string } | { ok: false; reason: "not_paid" | "taken" | "forbidden" }

/** Vincula uma compra paga à conta logada (usado na tela de entrega, logo após o pagamento). */
export async function claimRef(ref: string, accountId: string): Promise<ClaimResult> {
  const grant = await verifyPaidRef(ref)
  if (!grant) return { ok: false, reason: "not_paid" }
  if (grant.accountId && grant.accountId !== accountId) return { ok: false, reason: "forbidden" }
  await saveGrant({ ...grant, accountId })
  const { data } = await getServiceSupabase().from("member_entitlements").select("account_id").eq("source_ref", ref).maybeSingle()
  return data?.account_id === accountId ? { ok: true, slug: grant.pageSlug } : { ok: false, reason: "taken" }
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
  let query = getServiceSupabase().from("member_entitlements").select("*").eq("account_id", accountId).order("created_at", { ascending: false })
  if (slug) query = query.eq("page_slug", slug)
  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as EntitlementRow[]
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
  const { data, error } = await db
    .from("member_deliverables")
    .select("*")
    .eq("page_slug", slug)
    .eq("published", true)
    .order("created_at", { ascending: false })
    .order("position", { ascending: true })
  if (error) throw error

  const all = data ?? []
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
  const { data, error } = await db
    .from("member_deliverables")
    .select("*")
    .in("page_slug", [...allowedPlans.keys()])
    .eq("section", "post")
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(limit * 3)
  if (error) throw error

  const visible = (data ?? []).filter((item) => allowedPlans.get(item.page_slug)?.includes(item.plan as Plan)).slice(0, limit)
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
  const db = getServiceSupabase()
  const now = new Date().toISOString()
  let latestEnd: string | null = null

  for (const row of rows) {
    if (row.stripe_subscription_id) {
      try {
        const subscription = await getStripe().subscriptions.update(row.stripe_subscription_id, { cancel_at_period_end: true })
        const periodEnd = subscription.items.data[0]?.current_period_end
        const endsAt = periodEnd ? new Date(periodEnd * 1000).toISOString() : now
        await db.from("member_entitlements").update({ status: "canceling", canceled_at: now, ends_at: endsAt }).eq("id", row.id)
        if (!latestEnd || endsAt > latestEnd) latestEnd = endsAt
      } catch (error) {
        console.error("[members] stripe cancel failed", error instanceof Error ? error.message : "unknown")
        return { ok: false, reason: "failed" }
      }
    } else {
      await db.from("member_entitlements").update({ status: "canceled", canceled_at: now, ends_at: now }).eq("id", row.id)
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

export async function listSubscribersForAdmin(limit = 200): Promise<AdminSubscriber[]> {
  const db = getServiceSupabase()
  const { data, error } = await db.from("member_entitlements").select("*").order("created_at", { ascending: false }).limit(limit)
  if (error) throw error
  const rows = (data ?? []) as EntitlementRow[]
  const ids = [...new Set(rows.map((row) => row.account_id).filter((id): id is string => Boolean(id)))]
  const names = new Map<string, string>()
  if (ids.length) {
    const { data: accounts } = await db.from("accounts").select("id, username").in("id", ids)
    for (const account of accounts ?? []) names.set(account.id, account.username)
  }
  return rows.map((row) => ({
    id: row.id,
    username: row.account_id ? (names.get(row.account_id) ?? "—") : "",
    pageSlug: row.page_slug,
    plan: row.plan,
    status: isLive(row) ? row.status : "canceled",
    amount: row.amount,
    currency: row.currency,
    createdAt: row.created_at,
    claimed: Boolean(row.account_id),
  }))
}
