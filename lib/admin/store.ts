import { cache } from "react"
import { getServerSupabase } from "@/lib/supabase/server"
import { BUILTIN_PAGES, BUILTIN_REDIRECTORS, defaultConfig } from "./defaults"
import { fromMinor } from "@/lib/pricing/currencies"
import { convertToUsd, getRates } from "@/lib/pricing/rates"
import type { PaypalSale } from "@/lib/paypal/server"
import type { AdminConfig, AdminEvent } from "./types"

// Everything is stored in the existing `settings` key/value table so no migration is needed.
const CONFIG_KEY = "painel_config"
const EVENT_PREFIX = "evt:"
const PAGE_SIZE = 1000
const MAX_EVENTS = 150000

function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ])
}

function mergeWithBuiltins(stored: Partial<AdminConfig> | null): AdminConfig {
  const base = defaultConfig()
  if (!stored) return base

  const storedPages = Array.isArray(stored.pages) ? stored.pages : []
  const storedRedirectors = Array.isArray(stored.redirectors) ? stored.redirectors : []
  const page3 = storedPages.find((page) => page.slug === "page3") ?? BUILTIN_PAGES.find((page) => page.slug === "page3")

  const pages = [
    ...BUILTIN_PAGES.map((builtin) => {
      const saved = storedPages.find((p) => p.slug === builtin.slug)
      if (saved) {
        // A page5 já foi salva com o nome "page3" (cópia antiga): volta para o nome próprio.
        const name = builtin.slug === "page5" && saved.name === "page3" ? builtin.name : saved.name
  // Preços fixos por moeda do código valem quando o painel ainda não definiu aquela moeda.
  const currencyPrices = { ...builtin.currencyPrices, ...saved.currencyPrices }
  return { ...builtin, ...saved, name, currencyPrices, builtin: true, template: builtin.template, design: builtin.design }
  }
  if (builtin.slug === "page5" && page3) {
        return { ...builtin, ...structuredClone(page3), slug: builtin.slug, name: builtin.name, builtin: true, template: builtin.template, design: builtin.design }
      }
      return structuredClone(builtin)
    }),
    ...storedPages
      .filter((p) => !BUILTIN_PAGES.some((b) => b.slug === p.slug))
      .map((p) => ({ ...p, builtin: false })),
  ]

  const redirectors = [
    ...BUILTIN_REDIRECTORS.map((builtin) => {
      const saved = storedRedirectors.find((r) => r.slug === builtin.slug)
      if (!saved) return structuredClone(builtin)
      // natally2 passou a ter página própria (priv-en10): destino antigo salvo no painel migra para o novo.
      // chat4 também passou a ter página própria (priv-en11), cópia da priv-en6.
      const legacyTarget =
        (builtin.slug === "natally2" && saved.intlUrl === "/priv-en5") ||
        (builtin.slug === "chat4" && (saved.intlUrl === "/priv-en6" || saved.intlUrl === "/priv-en8"))
      const intlUrl = legacyTarget ? builtin.intlUrl : saved.intlUrl
      return { ...builtin, ...saved, intlUrl, builtin: true }
    }),
    ...storedRedirectors
      .filter((r) => !BUILTIN_REDIRECTORS.some((b) => b.slug === r.slug))
      .map((r) => ({ ...r, builtin: false })),
  ]

  return { pages, redirectors }
}

async function loadStoredConfig(): Promise<AdminConfig> {
  const { data, error } = await withTimeout(
    getServerSupabase().from("settings").select("value").eq("key", CONFIG_KEY).maybeSingle(),
    5000,
  )
  if (error) throw error
  const raw = (data?.value as string | undefined) ?? ""
  return mergeWithBuiltins(raw ? (JSON.parse(raw) as AdminConfig) : null)
}

export const getAdminConfig = cache(async (): Promise<AdminConfig> => {
  // Duas tentativas: uma falha passageira não pode derrubar páginas criadas no painel (404).
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await loadStoredConfig()
    } catch (error) {
      console.error("[admin] config load failed", error instanceof Error ? error.message : "unknown")
    }
  }
  return defaultConfig()
})

export async function saveAdminConfig(config: AdminConfig) {
  const merged = mergeWithBuiltins(config)
  const { error } = await getServerSupabase()
    .from("settings")
    .upsert(
      { key: CONFIG_KEY, value: JSON.stringify(merged), updated_at: new Date().toISOString() },
      { onConflict: "key" },
    )
  if (error) throw error
  return merged
}

export async function getSalesPage(slug: string) {
  const config = await getAdminConfig()
  return config.pages.find((p) => p.slug === slug) ?? null
}

export async function recordEvent(event: Omit<AdminEvent, "t"> & { t?: string }, uniqueId?: string): Promise<boolean> {
  const t = event.t ?? new Date().toISOString()
  const id = uniqueId ?? crypto.randomUUID().slice(0, 12)
  const key = `${EVENT_PREFIX}${t}:${event.type}:${id}`
  try {
    const { error } = await getServerSupabase()
      .from("settings")
      .upsert({ key, value: JSON.stringify({ ...event, t }) }, { onConflict: "key", ignoreDuplicates: true })
    if (error) throw error
    return true
  } catch (error) {
    console.error("[admin] event save failed", error instanceof Error ? error.message : "unknown")
    return false
  }
}

const SAFE_FILTER_VALUE = /^[a-z0-9_-]{1,60}$/i
const PARALLEL_PAGES = 8

// Os eventos são lidos do mais novo ao mais antigo: se o teto de leitura for atingido,
// o que fica de fora é o mais velho, nunca os dias mais recentes do período.
export async function listEvents(
  fromIso?: string,
  filter?: { kind?: string; target?: string },
  toIso?: string,
): Promise<AdminEvent[]> {
  const supabase = getServerSupabase()

  const build = <
    T extends {
      like: (column: string, pattern: string) => T
      gte: (column: string, value: string) => T
      lt: (column: string, value: string) => T
    },
  >(
    query: T,
  ) => {
    let q = query.like("key", `${EVENT_PREFIX}%`)
    if (fromIso) q = q.gte("key", `${EVENT_PREFIX}${fromIso}`)
    if (toIso) q = q.lt("key", `${EVENT_PREFIX}${toIso}`)
    if (filter?.kind && SAFE_FILTER_VALUE.test(filter.kind)) q = q.like("value", `%"kind":"${filter.kind}"%`)
    if (filter?.target && SAFE_FILTER_VALUE.test(filter.target)) q = q.like("value", `%"target":"${filter.target}"%`)
    return q
  }

  const { count, error: countError } = await build(supabase.from("settings").select("key", { count: "exact", head: true }))
  if (countError) throw countError
  const total = Math.min(count ?? 0, MAX_EVENTS)

  const offsets: number[] = []
  for (let offset = 0; offset < total; offset += PAGE_SIZE) offsets.push(offset)

  const events: AdminEvent[] = []
  for (let i = 0; i < offsets.length; i += PARALLEL_PAGES) {
    const batch = await Promise.all(
      offsets.slice(i, i + PARALLEL_PAGES).map(async (offset) => {
        const { data, error } = await build(supabase.from("settings").select("value"))
          .order("key", { ascending: false })
          .range(offset, offset + PAGE_SIZE - 1)
        if (error) throw error
        return data ?? []
      }),
    )
    for (const rows of batch) {
      for (const row of rows) {
        try {
          events.push(JSON.parse(row.value as string) as AdminEvent)
        } catch {
          // ignore malformed rows
        }
      }
    }
  }

  return events
}

type StripeLikeSession = {
  id: string
  created: number
  amount_total: number | null
  currency: string | null
  payment_status?: string
  metadata?: Record<string, string> | null
  customer_details?: { address?: { country?: string | null } | null } | null
}

export async function recordSaleFromSession(session: StripeLikeSession, fallbackCountry = "") {
  const deliveryProduct = session.metadata?.deliveryProduct
  const offerId = session.metadata?.offerId
  if (!deliveryProduct || !offerId || session.payment_status !== "paid") return

  const currency = (session.currency ?? "usd").toUpperCase()
  const amount = fromMinor(session.amount_total ?? 0, currency)
  const usd = convertToUsd(amount, currency, await getRates())

  await recordEvent(
    {
      t: new Date(session.created * 1000).toISOString(),
      type: "sale",
      kind: "page",
      target: deliveryProduct,
      offer: offerId,
      amount,
      currency,
      usd: usd > 0 ? usd : undefined,
      country: (session.metadata?.country || session.customer_details?.address?.country || fallbackCountry || "").toUpperCase(),
    },
    session.id,
  )
}

type StripeLikeIntent = {
  id: string
  created: number
  status: string
  amount: number
  amount_received?: number
  currency: string
  metadata?: Record<string, string> | null
}

// Vendas pagas pelo PayPal. O id do pedido evita duplicar o registro.
export async function recordSaleFromPaypal(sale: PaypalSale) {
  const usd = sale.amountUsd > 0 ? sale.amountUsd : convertToUsd(sale.amount, sale.currency, await getRates())
  await recordEvent(
    {
      t: sale.createdAt,
      type: "sale",
      kind: "page",
      target: sale.deliveryProduct,
      offer: sale.offerId,
      amount: sale.amount,
      currency: sale.currency,
      usd: usd > 0 ? usd : undefined,
      country: sale.country.toUpperCase(),
    },
    sale.id,
  )
}

// Vendas feitas no checkout próprio (PaymentIntent). O id do intent evita duplicar o registro.
export async function recordSaleFromIntent(intent: StripeLikeIntent) {
  const { deliveryProduct, offerId, source, country, amountUsd } = intent.metadata ?? {}
  if (source !== "inpriv" || !deliveryProduct || !offerId || intent.status !== "succeeded") return

  const currency = intent.currency.toUpperCase()
  const amount = fromMinor(intent.amount_received || intent.amount, currency)
  const declaredUsd = Number(amountUsd)
  const usd = Number.isFinite(declaredUsd) && declaredUsd > 0 ? declaredUsd : convertToUsd(amount, currency, await getRates())

  await recordEvent(
    {
      t: new Date(intent.created * 1000).toISOString(),
      type: "sale",
      kind: "page",
      target: deliveryProduct,
      offer: offerId,
      amount,
      currency,
      usd: usd > 0 ? usd : undefined,
      country: (country ?? "").toUpperCase(),
    },
    intent.id,
  )
}
