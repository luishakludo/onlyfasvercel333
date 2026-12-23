"use client"

import { useState } from "react"
import { BadgeDollarSign, Eye, Landmark, RefreshCw, ShoppingCart, TrendingUp, Users } from "lucide-react"
import type { Period } from "@/lib/admin/types"
import { ErrorNote } from "./clay"
import { formatInt, formatMoney, formatPct, formatUsd } from "./format"
import { ActivityChart, Kpi, Panel, PeriodPicker, RecentSales } from "./metric-parts"
import { useMetrics } from "./use-admin-data"

const salesText = (count: number) => `${formatInt(count)} ${count === 1 ? "venda aprovada" : "vendas aprovadas"}`

export function OverviewView() {
  const [period, setPeriod] = useState<Period>({ range: "today" })
  const { data, error, isLoading, isValidating, mutate } = useMetrics(period)
  const totals = data?.totals

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display hidden text-3xl font-bold lg:block">Visão geral</h2>
            <p className="text-sm text-ink/60 lg:mt-1">O essencial do site, atualizado sozinho.</p>
          </div>
          <button type="button" onClick={() => mutate()} aria-label="Atualizar números" className="clay-btn-soft clay-btn-icon shrink-0">
            <RefreshCw className={isValidating ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
          </button>
        </div>
        <PeriodPicker value={period} onChange={setPeriod} />
      </div>

      {error ? <ErrorNote>{error.message}</ErrorNote> : null}

      <Kpi
        hero
        accent="honey"
        icon={BadgeDollarSign}
        label="Faturamento total (em dólar)"
        value={totals ? formatUsd(totals.totalRevenueUsd) : null}
        sub={totals ? `${salesText(totals.sales + totals.sharkSales)} · Stripe + Shark convertida` : undefined}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Kpi
          icon={BadgeDollarSign}
          label="Stripe"
          value={totals ? formatUsd(totals.revenueUsd) : null}
          sub={totals ? salesText(totals.sales) : undefined}
        />
        <Kpi
          icon={Landmark}
          label="Shark"
          value={totals ? formatMoney(totals.sharkRevenueBrl, "BRL") : null}
          sub={totals ? `≈ ${formatUsd(totals.sharkRevenueUsd)} · ${salesText(totals.sharkSales)}` : undefined}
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
          <RecentSales sales={data?.recentSales.slice(0, 5) ?? []} inUsd />
        </Panel>
      </div>
    </div>
  )
}
