import { getAdminConfig, listEvents } from "@/lib/admin/store"
import { getVapidKeys, sendPushToDevices } from "./push"
import {
  addLog,
  claimAlert,
  deleteAlert,
  getLastRun,
  getMonitorConfig,
  getMonitorState,
  listAlerts,
  listDevices,
  listLogs,
  pruneLogs,
  reserveAlert,
  saveAlert,
  saveLastRun,
  saveMonitorState,
  toDeviceInfo,
} from "./store"
import type {
  LeadEvent,
  MonitorConfig,
  MonitorRow,
  MonitorSnapshot,
  MonitorState,
  MonitorSummary,
  RowStatus,
  StoredAlert,
} from "./types"

const MINUTE = 60_000
const BOOTSTRAP_MS = 24 * 60 * MINUTE
const OVERLAP_MS = 2 * MINUTE
// Página sem nenhum lead há mais que isso é tratada como inativa, não como queda.
const IDLE_LIMIT_MINUTES = 7 * 24 * 60
const RETRY_AFTER_MS = MINUTE
const MAX_ATTEMPTS = 5
const LEAD_TYPES = new Set<string>(["view", "click", "checkout", "visit"])

type Source = { slug: string; name: string; kind: "page" | "redirect"; active: boolean; eventType: LeadEvent | "visit" }

async function loadSources(config: MonitorConfig): Promise<Source[]> {
  const admin = await getAdminConfig()
  return [
    ...admin.pages.map((p) => ({
      slug: p.slug,
      name: p.name || p.slug,
      kind: "page" as const,
      active: p.active,
      eventType: config.leadEvent,
    })),
    ...admin.redirectors.map((r) => ({
      slug: r.slug,
      name: r.name || r.slug,
      kind: "redirect" as const,
      active: r.active,
      eventType: "visit" as const,
    })),
  ]
}

// Varredura incremental: lê só os eventos novos desde a última execução e guarda o último lead de cada página.
async function refreshState(now: Date): Promise<MonitorState> {
  const previous = await getMonitorState()
  const floor = now.getTime() - BOOTSTRAP_MS
  const from = previous ? Math.max(Date.parse(previous.scannedUntil) - OVERLAP_MS, floor) : floor
  const events = await listEvents(new Date(from).toISOString())

  const last = { ...(previous?.last ?? {}) }
  for (const event of events) {
    if (!LEAD_TYPES.has(event.type)) continue
    const key = `${event.type}:${event.target}`
    if (!last[key] || event.t > last[key]) last[key] = event.t
  }

  const next = { scannedUntil: now.toISOString(), last }
  await saveMonitorState(next)
  return next
}

function statusFor(
  config: MonitorConfig,
  monitored: boolean,
  minutes: number | null,
): RowStatus {
  if (!monitored) return "off"
  if (minutes === null || minutes > IDLE_LIMIT_MINUTES) return "nodata"
  if (minutes >= config.thresholdMinutes) return "critical"
  if (minutes >= config.thresholdMinutes / 2) return "attention"
  return "normal"
}

const STATUS_ORDER: Record<RowStatus, number> = { critical: 0, attention: 1, normal: 2, nodata: 3, off: 4 }

function evaluate(
  config: MonitorConfig,
  sources: Source[],
  state: MonitorState,
  alerts: Record<string, StoredAlert>,
  now: Date,
): MonitorRow[] {
  const rows = sources.map((source): MonitorRow => {
    const monitored =
      config.enabled && source.active && (config.mode === "all" || config.slugs.includes(source.slug))
    const lastLeadAt = state.last[`${source.eventType}:${source.slug}`] ?? null
    const minutes = lastLeadAt ? Math.max(0, Math.floor((now.getTime() - Date.parse(lastLeadAt)) / MINUTE)) : null
    const alert = alerts[source.slug]
    return {
      slug: source.slug,
      name: source.name,
      kind: source.kind,
      monitored,
      status: statusFor(config, monitored, minutes),
      lastLeadAt,
      minutesSince: minutes,
      alert: alert
        ? {
            startedAt: alert.startedAt,
            notifiedAt: alert.notifiedAt,
            sentCount: alert.sentCount,
            delivered: alert.delivered,
          }
        : null,
    }
  })

  return rows.sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || (b.minutesSince ?? 0) - (a.minutesSince ?? 0),
  )
}

function summarize(rows: MonitorRow[]): MonitorSummary {
  const monitored = rows.filter((r) => r.monitored)
  const withLead = rows.filter((r) => r.lastLeadAt && r.status !== "nodata")
  const latest = withLead.reduce<MonitorRow | null>(
    (best, row) => (!best || (row.lastLeadAt as string) > (best.lastLeadAt as string) ? row : best),
    null,
  )
  return {
    monitored: monitored.length,
    normal: monitored.filter((r) => r.status === "normal" || r.status === "attention").length,
    silent: monitored.filter((r) => r.status === "critical").length,
    activeAlerts: rows.filter((r) => r.alert).length,
    lastLead: latest ? { slug: latest.slug, name: latest.name, at: latest.lastLeadAt as string } : null,
    minutesSinceLast: latest?.minutesSince ?? null,
  }
}

export async function buildSnapshot(now = new Date()): Promise<MonitorSnapshot> {
  const config = await getMonitorConfig()
  const [state, alerts, sources, devices, logs, lastRun, vapid] = await Promise.all([
    refreshState(now),
    listAlerts(),
    loadSources(config),
    listDevices(),
    listLogs(30),
    getLastRun(),
    getVapidKeys(),
  ])
  const rows = evaluate(config, sources, state, alerts, now)
  return {
    serverTime: now.toISOString(),
    config,
    rows,
    summary: summarize(rows),
    devices: devices.map(toDeviceInfo),
    logs,
    lastRun,
    vapidPublicKey: vapid.publicKey,
  }
}

function alertMessage(name: string, minutes: number) {
  return {
    title: "⚠️ ALERTA DE LEADS",
    body: `A página ${name} está há ${minutes} minutos sem receber novos leads. Verifique se está tudo funcionando corretamente.`,
  }
}

export type RunResult = { checked: number; newAlerts: number; resolved: number; sent: number; ms: number }

// Uma passada completa: varre, abre/encerra alertas e envia push. Pode rodar em paralelo sem duplicar.
export async function runMonitor(origin: string, now = new Date()): Promise<RunResult> {
  const startedAt = Date.now()
  const config = await getMonitorConfig()
  const [state, alerts, sources] = await Promise.all([refreshState(now), listAlerts(), loadSources(config)])
  const rows = evaluate(config, sources, state, alerts, now)
  const result: RunResult = { checked: rows.filter((r) => r.monitored).length, newAlerts: 0, resolved: 0, sent: 0, ms: 0 }

  const deviceCount = config.pushEnabled ? (await listDevices()).length : 0

  async function notify(row: MonitorRow, alert: StoredAlert) {
    const minutes = row.minutesSince ?? config.thresholdMinutes
    const message = alertMessage(row.name, minutes)
    let delivered = 0
    if (config.pushEnabled) {
      const push = await sendPushToDevices({ ...message, url: "/admin/monitoramento", tag: `lead-alert-${row.slug}` }, origin)
      delivered = push.delivered
      if (push.devices === 0) {
        await addLog({ kind: "push", slug: row.slug, message: `Alerta de ${row.name} sem dispositivo para receber a notificação.` })
      } else if (push.failed > 0 || push.removed > 0) {
        await addLog({
          kind: "error",
          slug: row.slug,
          message: `Notificação de ${row.name}: ${push.delivered} entregue(s), ${push.failed} com falha, ${push.removed} dispositivo(s) expirado(s) removido(s).`,
        })
      }
    }
    result.sent += delivered
    await saveAlert({
      ...alert,
      notifiedAt: delivered > 0 ? now.toISOString() : alert.notifiedAt,
      sentCount: alert.sentCount + (delivered > 0 ? 1 : 0),
      delivered,
    })
  }

  for (const row of rows) {
    let alert = alerts[row.slug]
    const wantsAlert = row.monitored && row.status === "critical" && row.lastLeadAt !== null

    if (alert && (!wantsAlert || alert.lastLeadAt !== row.lastLeadAt)) {
      await deleteAlert(row.slug)
      result.resolved++
      await addLog({
        kind: "resolved",
        slug: row.slug,
        message: row.monitored && row.status !== "critical" && row.status !== "nodata"
          ? `${row.name} voltou a receber leads. Alerta resolvido.`
          : `Alerta de ${row.name} encerrado.`,
      })
      alert = undefined as unknown as StoredAlert
    }

    if (!wantsAlert) continue

    if (!alert) {
      const fresh: StoredAlert = {
        slug: row.slug,
        name: row.name,
        startedAt: now.toISOString(),
        lastLeadAt: row.lastLeadAt as string,
        notifiedAt: null,
        lastAttemptAt: now.toISOString(),
        attempts: 1,
        sentCount: 0,
        delivered: 0,
      }
      if (!(await claimAlert(fresh))) continue
      result.newAlerts++
      await addLog({
        kind: "alert",
        slug: row.slug,
        message: `${row.name} está há ${row.minutesSince} minutos sem receber leads.`,
      })
      await notify(row, fresh)
      continue
    }

    if (!config.pushEnabled) continue

    const sinceAttempt = now.getTime() - Date.parse(alert.lastAttemptAt)
    const neverDelivered = alert.notifiedAt === null
    const retryNeeded = neverDelivered && deviceCount > 0 && alert.attempts < MAX_ATTEMPTS && sinceAttempt >= RETRY_AFTER_MS
    const resendDue =
      !neverDelivered &&
      config.resendMinutes > 0 &&
      now.getTime() - Date.parse(alert.notifiedAt as string) >= config.resendMinutes * MINUTE

    if (!retryNeeded && !resendDue) continue

    const reserved: StoredAlert = { ...alert, lastAttemptAt: now.toISOString(), attempts: alert.attempts + 1 }
    if (!(await reserveAlert(alert, reserved))) continue
    await notify(row, reserved)
  }

  result.ms = Date.now() - startedAt
  await saveLastRun({ t: now.toISOString(), ...result })
  await pruneLogs(now)
  return result
}
