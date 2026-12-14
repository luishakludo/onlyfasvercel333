"use client"

import { useState } from "react"
import Link from "next/link"
import { Activity, AlertTriangle, BellOff, CheckCircle2, ChevronRight, Radar, RefreshCw, Smartphone } from "lucide-react"
import { cn } from "@/lib/utils"
import type { LogKind } from "@/lib/monitor/types"
import { EmptyNote, ErrorNote } from "../clay"
import { formatDateTime, formatInt } from "../format"
import { Kpi } from "../metric-parts"
import { MonitorPagesList } from "./monitor-pages-list"
import { MonitorSettings } from "./monitor-settings"
import { formatDuration, useMonitor } from "./use-monitor"

const LOG_DOT: Record<LogKind, string> = {
  alert: "bg-red-500",
  resolved: "bg-jade",
  push: "bg-honey",
  error: "bg-red-500",
  info: "bg-ink/30",
}

export function MonitorView() {
  const { data, error, isLoading, saveConfig, runNow } = useMonitor()
  const [checking, setChecking] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)

  async function check() {
    setChecking(true)
    setRunError(null)
    try {
      await runNow()
    } catch (e) {
      setRunError(e instanceof Error ? e.message : "Não foi possível verificar agora.")
    } finally {
      setChecking(false)
    }
  }

  if (!data) {
    return error ? (
      <ErrorNote>{error.message}</ErrorNote>
    ) : (
      <p role="status" className="clay-inset px-4 py-10 text-center text-ink/60">
        {isLoading ? "Carregando o monitoramento..." : "Sem dados."}
      </p>
    )
  }

  const { summary, config, devices, rows, logs, lastRun } = data
  const silent = summary.silent
  const allGood = config.enabled && silent === 0

  return (
    <div className="flex flex-col gap-5">
      <section
        aria-label="Situação atual"
        className={cn(
          "admin-rise clay clay-hero flex flex-col gap-4 p-5",
          silent > 0 ? "clay-hero-honey" : "clay-hero-jade",
        )}
      >
        <div className="flex items-start gap-3">
          <span className={cn("clay-chip", silent > 0 ? "clay-chip-honey" : "clay-chip-jade")}>
            {!config.enabled ? (
              <BellOff className="size-5 text-ink/60" aria-hidden="true" />
            ) : silent > 0 ? (
              <AlertTriangle className="size-5 text-honey" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-5 text-jade" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-balance">
              {!config.enabled
                ? "Monitoramento desligado"
                : silent > 0
                  ? `${silent} ${silent === 1 ? "página sem leads" : "páginas sem leads"}`
                  : "Tudo certo por aqui"}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/70 text-pretty">
              {summary.lastLead && summary.minutesSinceLast !== null
                ? `Último lead em ${summary.lastLead.name}, há ${formatDuration(summary.minutesSinceLast)}.`
                : "Ainda não há leads recentes para acompanhar."}
              {allGood ? " Nenhuma página passou do tempo limite." : null}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="clay-btn" onClick={check} disabled={checking}>
            <RefreshCw className={cn("size-4", checking && "animate-spin")} aria-hidden="true" />
            {checking ? "Verificando..." : "Verificar agora"}
          </button>
          <p className="text-sm text-ink/60">
            {lastRun ? `Última verificação às ${formatDateTime(lastRun.t)}` : "Aguardando a primeira verificação"}
          </p>
        </div>
        {runError ? <ErrorNote>{runError}</ErrorNote> : null}
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Radar} label="Monitoradas" value={formatInt(summary.monitored)} />
        <Kpi icon={Activity} label="Normais" value={formatInt(summary.normal)} />
        <Kpi icon={AlertTriangle} label="Sem leads" value={formatInt(silent)} accent="honey" />
        <Kpi icon={BellOff} label="Alertas abertos" value={formatInt(summary.activeAlerts)} accent="honey" />
      </div>

      {config.pushEnabled && devices.length === 0 ? (
        <Link
          href="/admin/aplicativo"
          className="clay flex min-h-14 items-center gap-3 p-4 transition-transform active:scale-[0.99]"
        >
          <span className="clay-chip clay-chip-honey">
            <Smartphone className="size-5 text-honey" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Conecte seu celular para receber os alertas</span>
            <span className="block text-sm text-ink/60">Nenhum aparelho conectado ainda.</span>
          </span>
          <ChevronRight className="size-5 text-ink/40" aria-hidden="true" />
        </Link>
      ) : (
        <Link
          href="/admin/aplicativo"
          className="clay flex min-h-14 items-center gap-3 p-4 transition-transform active:scale-[0.99]"
        >
          <span className="clay-chip clay-chip-jade">
            <Smartphone className="size-5 text-jade" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">
              {devices.length} {devices.length === 1 ? "aparelho conectado" : "aparelhos conectados"}
            </span>
            <span className="block text-sm text-ink/60">Gerenciar app e notificações</span>
          </span>
          <ChevronRight className="size-5 text-ink/40" aria-hidden="true" />
        </Link>
      )}

      <section aria-labelledby="monitor-pages" className="flex flex-col gap-3">
        <h2 id="monitor-pages" className="font-display text-lg font-bold">
          Páginas
        </h2>
        <MonitorPagesList rows={rows} />
      </section>

      <MonitorSettings config={config} rows={rows} onSave={saveConfig} />

      <section aria-labelledby="monitor-log" className="clay flex flex-col gap-3 p-5">
        <h2 id="monitor-log" className="font-display text-lg font-bold">
          Histórico
        </h2>
        {logs.length === 0 ? (
          <EmptyNote>Nada registrado ainda. Alertas e envios aparecem aqui.</EmptyNote>
        ) : (
          <ul className="flex flex-col gap-3">
            {logs.map((log, index) => (
              <li key={`${log.t}-${index}`} className="flex items-start gap-3">
                <span className={cn("mt-2 size-2 shrink-0 rounded-full", LOG_DOT[log.kind])} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[15px] leading-snug text-pretty">{log.message}</p>
                  <p className="text-sm text-ink/50">{formatDateTime(log.t)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
