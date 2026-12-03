"use client"

import { useState } from "react"
import { BadgeDollarSign, Eye, RefreshCw, Users } from "lucide-react"
import type { MetricsRange } from "@/lib/admin/types"
import { ErrorNote } from "./clay"
import { formatInt, formatPct, formatUsd } from "./format"
import { ActivityChart, Kpi, Panel, RangeTabs, RecentSales } from "./metric-parts"
import { useMetrics } from "./use-admin-data"

export function OverviewView() {
  const [range, setRange] = useState<MetricsRange>("today")
  const { data, error, isLoading, isValidating, mutate } = useMetrics(range)
  const totals = data?.totals

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display hidden text-3xl font-bold lg:block">Visão geral</h2>
          <p className="text-sm text-ink/60 lg:mt-1">O essencial do site, atualizado sozinho.</p>
        </div>
        <div className="flex items-center gap-2">
          <RangeTabs value={range} onChange={setRange} />
          <button type="button" onClick={() => mutate()} aria-label="Atualizar números" className="clay-btn-soft clay-btn-icon">
            <RefreshCw className={isValidating ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
          </button>
        </div>
      </div>

      {error ? <ErrorNote>{error.message}</ErrorNote> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Users} label="Acessos" value={totals ? formatInt(totals.visits) : "—"} sub="Nos links" />
        <Kpi icon={Eye} label="Visualizações" value={totals ? formatInt(totals.views) : "—"} sub="Páginas abertas" />
        <Kpi
          icon={BadgeDollarSign}
          label="Vendas"
          value={totals ? formatInt(totals.sales) : "—"}
          sub={totals ? `${formatPct(totals.sales, totals.checkouts)} dos checkouts` : undefined}
          accent="honey"
        />
        <Kpi icon={BadgeDollarSign} label="Faturamento" value={totals ? formatUsd(totals.revenueUsd) : "—"} accent="honey" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Acessos e vendas" description="Como o movimento evoluiu no período.">
          {isLoading ? <div className="clay-inset h-64 animate-pulse" /> : <ActivityChart series={data?.series ?? []} />}
        </Panel>
        <Panel title="Últimas vendas" description="As compras mais recentes aprovadas.">
          <RecentSales sales={data?.recentSales.slice(0, 5) ?? []} />
        </Panel>
      </div>
    </div>
  )
}
