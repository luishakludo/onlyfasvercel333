import { cache } from "react"
import { getServerSupabase } from "@/lib/supabase/server"
import { BUILTIN_PAGES, BUILTIN_REDIRECTORS, defaultConfig } from "./defaults"
import type { AdminConfig, AdminEvent } from "./types"

// Everything is stored in the existing `settings` key/value table so no migration is needed.
const CONFIG_KEY = "painel_config"
const EVENT_PREFIX = "evt:"
const PAGE_SIZE = 1000
const MAX_EVENTS = 50000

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

  const pages = [
    ...BUILTIN_PAGES.map((builtin) => {
      const saved = storedPages.find((p) => p.slug === builtin.slug)
      return saved ? { ...builtin, ...saved, builtin: true, template: builtin.template } : structuredClone(builtin)
    }),
    ...storedPages
      .filter((p) => !BUILTIN_PAGES.some((b) => b.slug === p.slug))
      .map((p) => ({ ...p, builtin: false })),
  ]

  const redirectors = [
    ...BUILTIN_REDIRECTORS.map((builtin) => {
      const saved = storedRedirectors.find((r) => r.slug === builtin.slug)
      return saved ? { ...builtin, ...saved, builtin: true } : structuredClone(builtin)
    }),
    ...storedRedirectors
      .filter((r) => !BUILTIN_REDIRECTORS.some((b) => b.slug === r.slug))
      .map((r) => ({ ...r, builtin: false })),
  ]

  return { pages, redirectors }
}

export const getAdminConfig = cache(async (): Promise<AdminConfig> => {
  try {
    const { data } = await withTimeout(
      getServerSupabase().from("settings").select("value").eq("key", CONFIG_KEY).maybeSingle(),
      2500,
    )
    const raw = (data?.value as string | undefined) ?? ""
    return mergeWithBuiltins(raw ? (JSON.parse(raw) as AdminConfig) : null)
  } catch (error) {
    console.error("[admin] config load failed", error instanceof Error ? error.message : "unknown")
    return defaultConfig()
  }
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

export async function listEvents(fromIso?: string): Promise<AdminEvent[]> {
  const supabase = getServerSupabase()
  const events: AdminEvent[] = []

  for (let offset = 0; offset < MAX_EVENTS; offset += PAGE_SIZE) {
    let query = supabase.from("settings").select("value").like("key", `${EVENT_PREFIX}%`)
    if (fromIso) query = query.gte("key", `${EVENT_PREFIX}${fromIso}`)
    const { data, error } = await query.order("key", { ascending: true }).range(offset, offset + PAGE_SIZE - 1)
    if (error) throw error
    for (const row of data ?? []) {
      try {
        events.push(JSON.parse(row.value as string) as AdminEvent)
      } catch {
        // ignore malformed rows
      }
    }
    if (!data || data.length < PAGE_SIZE) break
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

const ZERO_DECIMAL = new Set(["clp", "jpy", "krw"])

export async function recordSaleFromSession(session: StripeLikeSession, fallbackCountry = "") {
  const deliveryProduct = session.metadata?.deliveryProduct
  const offerId = session.metadata?.offerId
  if (!deliveryProduct || !offerId || session.payment_status !== "paid") return

  const currency = (session.currency ?? "usd").toLowerCase()
  const amount = (session.amount_total ?? 0) / (ZERO_DECIMAL.has(currency) ? 1 : 100)

  await recordEvent(
    {
      t: new Date(session.created * 1000).toISOString(),
      type: "sale",
      kind: "page",
      target: deliveryProduct,
      offer: offerId,
      amount,
      currency: currency.toUpperCase(),
      country: (session.metadata?.country || session.customer_details?.address?.country || fallbackCountry || "").toUpperCase(),
    },
    session.id,
  )
}
