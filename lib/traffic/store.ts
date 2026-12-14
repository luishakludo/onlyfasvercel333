import { getServerSupabase } from "@/lib/supabase/server"
import { defaultPolicy, defaultTrafficConfig, openRules } from "./defaults"
import { trafficConfigSchema } from "./schema"
import type { PagePolicy, TrafficConfig, TrafficRules } from "./types"

// Guardado na tabela `settings` já existente, então não precisa de migração.
const TRAFFIC_KEY = "traffic_config"
const CACHE_MS = 15_000

let cache: { at: number; value: TrafficConfig } | null = null

function mergeRules(saved: Partial<TrafficRules> | undefined): TrafficRules {
  const base = openRules()
  return { ...base, ...saved, devices: { ...base.devices, ...saved?.devices } }
}

function normalize(raw: unknown): TrafficConfig {
  const fallback = defaultTrafficConfig()
  if (!raw || typeof raw !== "object") return fallback
  const input = raw as Partial<TrafficConfig>
  const pages: Record<string, PagePolicy> = {}
  for (const [key, policy] of Object.entries(input.pages ?? {})) {
    const base = defaultPolicy()
    pages[key] = {
      ...base,
      ...policy,
      rules: mergeRules(policy?.rules),
      pixel: { ...base.pixel, ...policy?.pixel },
      events: { ...base.events, ...policy?.events },
    }
  }
  return {
    global: {
      ...fallback.global,
      ...input.global,
      rules: mergeRules(input.global?.rules),
    },
    pages,
  }
}

// Falha aberta: qualquer erro de leitura devolve o padrão permissivo para o site nunca cair por causa disto.
export async function getTrafficConfig(options: { fresh?: boolean } = {}): Promise<TrafficConfig> {
  if (!options.fresh && cache && Date.now() - cache.at < CACHE_MS) return cache.value
  try {
    const { data, error } = await getServerSupabase().from("settings").select("value").eq("key", TRAFFIC_KEY).maybeSingle()
    if (error) throw error
    const parsed = data?.value ? (JSON.parse(data.value as string) as unknown) : null
    const value = normalize(parsed)
    cache = { at: Date.now(), value }
    return value
  } catch {
    return cache?.value ?? defaultTrafficConfig()
  }
}

export async function saveTrafficConfig(input: unknown) {
  const parsed = trafficConfigSchema.safeParse(input)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { ok: false as const, error: issue?.message ?? "Configuração inválida." }
  }
  const value = normalize(parsed.data)
  const { error } = await getServerSupabase()
    .from("settings")
    .upsert({ key: TRAFFIC_KEY, value: JSON.stringify(value), updated_at: new Date().toISOString() }, { onConflict: "key" })
  if (error) return { ok: false as const, error: "Não foi possível salvar." }
  cache = { at: Date.now(), value }
  return { ok: true as const, config: value }
}

export async function getPagePolicy(slug: string) {
  const config = await getTrafficConfig()
  return { config, policy: config.pages[slug] ?? null }
}
