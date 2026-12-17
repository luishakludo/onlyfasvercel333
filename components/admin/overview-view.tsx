"use client"

import { useState } from "react"
import { BadgeDollarSign, Eye, Landmark, RefreshCw, ShoppingCart, TrendingUp, Users } from "lucide-react"
import type { MetricsRange } from "@/lib/admin/types"
import { ErrorNote } from "./clay"
import { formatInt, formatMoney, formatPct, formatUsd } from "./format"
import { ActivityChart, Kpi, Panel, RangeTabs, RecentSales } from "./metric-parts"
import { useMetrics } from "./use-admin-data"

const salesText = (count: number) => `${formatInt(count)} ${count === 1 ? "venda aprovada" : "vendas aprovadas"}`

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

      <div className="grid gap-3 sm:grid-cols-2">
        <Kpi
          hero
          accent="honey"
          icon={BadgeDollarSign}
          label="Faturamento Stripe"
          value={totals ? formatUsd(totals.revenueUsd) : null}
          sub={totals ? salesText(totals.sales) : undefined}
        />
        <Kpi
          hero
          accent="jade"
          icon={Landmark}
          label="Faturamento Shark"
          value={totals ? formatMoney(totals.sharkRevenueBrl, "BRL") : null}
          sub={totals ? salesText(totals.sharkSales) : undefined}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Users} label="Acessos" value={totals ? formatInt(totals.visits) : null} sub="Nos links" />
        <Kpi icon={Eye} label="Visualizações" value={totals ? formatInt(totals.views) : null} sub="Páginas abertas" />
        <Kpi
          icon={ShoppingCart}
          label="Checkouts"
          value={totals ? formatInt(totals.checkouts) : null}
          sub={totals ? `${formatPct(totals.checkouts, totals.clicks)} dos cliques` : undefined}
        />
        <Kpi
          icon={TrendingUp}
          label="Conversão"
          value={totals ? formatPct(totals.sales, totals.checkouts) : null}
          sub="Vendas sobre checkouts"
          accent="honey"
        />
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
