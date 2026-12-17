export const THRESHOLD_OPTIONS = [15, 30, 60, 120] as const
export const RESEND_OPTIONS = [0, 30, 60, 120, 240] as const

export type LeadEvent = "view" | "click" | "checkout"

export type MonitorConfig = {
  enabled: boolean
  thresholdMinutes: number
  resendMinutes: number
  pushEnabled: boolean
  leadEvent: LeadEvent
  mode: "all" | "selected"
  slugs: string[]
}

export const DEFAULT_MONITOR_CONFIG: MonitorConfig = {
  enabled: true,
  thresholdMinutes: 30,
  resendMinutes: 0,
  pushEnabled: true,
  leadEvent: "view",
  mode: "all",
  slugs: [],
}

export type MonitorState = {
  scannedUntil: string
  last: Record<string, string>
}

export type StoredAlert = {
  slug: string
  name: string
  startedAt: string
  lastLeadAt: string
  notifiedAt: string | null
  lastAttemptAt: string
  attempts: number
  sentCount: number
  delivered: number
}

export type StoredDevice = {
  endpoint: string
  keys: { p256dh: string; auth: string }
  label: string
  platform: string
  createdAt: string
  lastOkAt: string | null
  lastError: string | null
}

export type DeviceInfo = {
  id: string
  label: string
  platform: string
  createdAt: string
  lastOkAt: string | null
  lastError: string | null
  endpoint: string
}

export type LogKind = "alert" | "resolved" | "push" | "error" | "info"

export type LogEntry = {
  t: string
  kind: LogKind
  message: string
  slug?: string
}

export type RowStatus = "normal" | "attention" | "critical" | "nodata" | "off"

export type MonitorRow = {
  slug: string
  name: string
  kind: "page" | "redirect"
  monitored: boolean
  status: RowStatus
  lastLeadAt: string | null
  minutesSince: number | null
  alert: {
    startedAt: string
    notifiedAt: string | null
    sentCount: number
    delivered: number
  } | null
}

export type MonitorSummary = {
  monitored: number
  normal: number
  silent: number
  activeAlerts: number
  lastLead: { slug: string; name: string; at: string } | null
  minutesSinceLast: number | null
}

export type LastRun = {
  t: string
  checked: number
  newAlerts: number
  resolved: number
  sent: number
  ms: number
}

export type MonitorSnapshot = {
  serverTime: string
  config: MonitorConfig
  rows: MonitorRow[]
  summary: MonitorSummary
  devices: DeviceInfo[]
  logs: LogEntry[]
  lastRun: LastRun | null
  vapidPublicKey: string
}
