import { createHash, randomUUID } from "node:crypto"
import { getServerSupabase } from "@/lib/supabase/server"
import {
  DEFAULT_MONITOR_CONFIG,
  RESEND_OPTIONS,
  THRESHOLD_OPTIONS,
  type DeviceInfo,
  type LastRun,
  type LeadEvent,
  type LogEntry,
  type MonitorConfig,
  type MonitorState,
  type StoredAlert,
  type StoredDevice,
} from "./types"

// Tudo fica na tabela `settings` (chave/valor), igual ao resto do painel: sem migração.
const CONFIG_KEY = "monitor:config"
const STATE_KEY = "monitor:state"
const LASTRUN_KEY = "monitor:lastrun"
const VAPID_KEY = "monitor:vapid"
const ALERT_PREFIX = "monitor:alert:"
const DEVICE_PREFIX = "monitor:device:"
const LOG_PREFIX = "monitor:log:"
const LOG_RETENTION_MS = 14 * 24 * 60 * 60 * 1000

const db = () => getServerSupabase()

function parse<T>(raw: string | null | undefined): T | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

async function kvGet(key: string): Promise<string | null> {
  const { data, error } = await db().from("settings").select("value").eq("key", key).maybeSingle()
  if (error) throw error
  return (data?.value as string | null | undefined) ?? null
}

async function kvSet(key: string, value: string) {
  const { error } = await db()
    .from("settings")
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" })
  if (error) throw error
}

async function kvDelete(key: string) {
  const { error } = await db().from("settings").delete().eq("key", key)
  if (error) throw error
}

async function kvList(prefix: string, options: { limit?: number; descending?: boolean } = {}) {
  const { data, error } = await db()
    .from("settings")
    .select("key,value")
    .like("key", `${prefix}%`)
    .order("key", { ascending: !options.descending })
    .limit(options.limit ?? 1000)
  if (error) throw error
  return (data ?? []) as { key: string; value: string }[]
}

// ---------- Configuração ----------

export function normalizeConfig(input: Partial<MonitorConfig> | null): MonitorConfig {
  const base = DEFAULT_MONITOR_CONFIG
  const value = input ?? {}
  const leadEvents: LeadEvent[] = ["view", "click", "checkout"]
  return {
    enabled: typeof value.enabled === "boolean" ? value.enabled : base.enabled,
    thresholdMinutes: (THRESHOLD_OPTIONS as readonly number[]).includes(value.thresholdMinutes ?? -1)
      ? (value.thresholdMinutes as number)
      : base.thresholdMinutes,
    resendMinutes: (RESEND_OPTIONS as readonly number[]).includes(value.resendMinutes ?? -1)
      ? (value.resendMinutes as number)
      : base.resendMinutes,
    pushEnabled: typeof value.pushEnabled === "boolean" ? value.pushEnabled : base.pushEnabled,
    leadEvent: leadEvents.includes(value.leadEvent as LeadEvent) ? (value.leadEvent as LeadEvent) : base.leadEvent,
    mode: value.mode === "selected" ? "selected" : "all",
    slugs: Array.isArray(value.slugs) ? [...new Set(value.slugs.filter((s) => typeof s === "string").slice(0, 200))] : [],
  }
}

export async function getMonitorConfig(): Promise<MonitorConfig> {
  return normalizeConfig(parse<Partial<MonitorConfig>>(await kvGet(CONFIG_KEY)))
}

export async function saveMonitorConfig(config: MonitorConfig) {
  await kvSet(CONFIG_KEY, JSON.stringify(config))
}

// ---------- Estado de varredura ----------

export async function getMonitorState() {
  return parse<MonitorState>(await kvGet(STATE_KEY))
}

export async function saveMonitorState(state: MonitorState) {
  await kvSet(STATE_KEY, JSON.stringify(state))
}

export async function resetMonitorState() {
  await kvDelete(STATE_KEY)
}

export async function getLastRun() {
  return parse<LastRun>(await kvGet(LASTRUN_KEY))
}

export async function saveLastRun(run: LastRun) {
  await kvSet(LASTRUN_KEY, JSON.stringify(run))
}

// ---------- Alertas ativos ----------

export async function listAlerts(): Promise<Record<string, StoredAlert>> {
  const rows = await kvList(ALERT_PREFIX)
  const out: Record<string, StoredAlert> = {}
  for (const row of rows) {
    const alert = parse<StoredAlert>(row.value)
    if (alert) out[alert.slug] = alert
  }
  return out
}

// Insert (não upsert): só uma execução consegue abrir o alerta de uma página.
export async function claimAlert(alert: StoredAlert): Promise<boolean> {
  const { error } = await db()
    .from("settings")
    .insert({ key: `${ALERT_PREFIX}${alert.slug}`, value: JSON.stringify(alert) })
  if (!error) return true
  if (error.code === "23505") return false
  throw error
}

// Troca condicional: só atualiza se ninguém mexeu no alerta desde que o lemos.
export async function reserveAlert(previous: StoredAlert, next: StoredAlert): Promise<boolean> {
  const { data, error } = await db()
    .from("settings")
    .update({ value: JSON.stringify(next), updated_at: new Date().toISOString() })
    .eq("key", `${ALERT_PREFIX}${previous.slug}`)
    .eq("value", JSON.stringify(previous))
    .select("key")
  if (error) throw error
  return (data ?? []).length > 0
}

export async function saveAlert(alert: StoredAlert) {
  await kvSet(`${ALERT_PREFIX}${alert.slug}`, JSON.stringify(alert))
}

export async function deleteAlert(slug: string) {
  await kvDelete(`${ALERT_PREFIX}${slug}`)
}

// ---------- Dispositivos (inscrições push) ----------

export function deviceIdFor(endpoint: string) {
  return createHash("sha256").update(endpoint).digest("hex").slice(0, 24)
}

export function platformFor(endpoint: string) {
  try {
    const host = new URL(endpoint).hostname
    if (host.endsWith("push.apple.com")) return "Apple"
    if (host.includes("mozilla")) return "Firefox"
    if (host.includes("googleapis.com")) return "Chrome / Android"
    if (host.includes("windows.com")) return "Edge / Windows"
    return host
  } catch {
    return "Desconhecido"
  }
}

export async function listDevices(): Promise<(StoredDevice & { id: string })[]> {
  const rows = await kvList(DEVICE_PREFIX)
  return rows.flatMap((row) => {
    const device = parse<StoredDevice>(row.value)
    return device ? [{ ...device, id: row.key.slice(DEVICE_PREFIX.length) }] : []
  })
}

export function toDeviceInfo(device: StoredDevice & { id: string }): DeviceInfo {
  return {
    id: device.id,
    label: device.label,
    platform: device.platform,
    createdAt: device.createdAt,
    lastOkAt: device.lastOkAt,
    lastError: device.lastError,
    endpoint: device.endpoint,
  }
}

export async function saveDevice(device: StoredDevice) {
  await kvSet(`${DEVICE_PREFIX}${deviceIdFor(device.endpoint)}`, JSON.stringify(device))
}

// Aparelhos de clientes ficam em outro prefixo para nunca receberem os alertas internos do painel.
const CUSTOMER_DEVICE_PREFIX = "push:customer:"

export async function saveCustomerDevice(device: StoredDevice & { locale: string }) {
  await kvSet(`${CUSTOMER_DEVICE_PREFIX}${deviceIdFor(device.endpoint)}`, JSON.stringify(device))
}

export async function deleteCustomerDevice(endpoint: string) {
  await kvDelete(`${CUSTOMER_DEVICE_PREFIX}${deviceIdFor(endpoint)}`)
}

export async function deleteDevice(endpointOrId: string) {
  const id = endpointOrId.startsWith("http") ? deviceIdFor(endpointOrId) : endpointOrId
  await kvDelete(`${DEVICE_PREFIX}${id}`)
}

// ---------- Logs ----------

export async function addLog(entry: Omit<LogEntry, "t"> & { t?: string }) {
  const t = entry.t ?? new Date().toISOString()
  try {
    await kvSet(`${LOG_PREFIX}${t}:${randomUUID().slice(0, 8)}`, JSON.stringify({ ...entry, t }))
  } catch (error) {
    console.error("[monitor] log failed", error instanceof Error ? error.message : "unknown")
  }
}

export async function listLogs(limit = 30): Promise<LogEntry[]> {
  const rows = await kvList(LOG_PREFIX, { limit, descending: true })
  return rows.flatMap((row) => {
    const entry = parse<LogEntry>(row.value)
    return entry ? [entry] : []
  })
}

export async function pruneLogs(now: Date) {
  const cutoff = new Date(now.getTime() - LOG_RETENTION_MS).toISOString()
  await db().from("settings").delete().like("key", `${LOG_PREFIX}%`).lt("key", `${LOG_PREFIX}${cutoff}`)
}

// ---------- Chaves VAPID ----------

export type VapidKeys = { publicKey: string; privateKey: string }

export async function getStoredVapid(): Promise<VapidKeys | null> {
  return parse<VapidKeys>(await kvGet(VAPID_KEY))
}

// Insert com conflito ignorado: se duas requisições gerarem ao mesmo tempo, vale a primeira.
export async function storeVapidIfMissing(keys: VapidKeys) {
  await db()
    .from("settings")
    .upsert({ key: VAPID_KEY, value: JSON.stringify(keys) }, { onConflict: "key", ignoreDuplicates: true })
}
