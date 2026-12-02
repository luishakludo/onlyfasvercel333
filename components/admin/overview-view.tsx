"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, BadgeDollarSign, Eye, FileText, MousePointerClick, RefreshCw, Shuffle, ShoppingCart, Users } from "lucide-react"
import type { MetricsRange } from "@/lib/admin/types"
import { ErrorNote } from "./clay"
import { formatInt, formatPct, formatUsd } from "./format"
import { ActivityChart, Funnel, Kpi, Panel, RangeTabs, RecentSales } from "./metric-parts"
import { useAdminConfig, useMetrics } from "./use-admin-data"

export function OverviewView() {
  const [range, setRange] = useState<MetricsRange>("today")
  const { data, error, isLoading, isValidating, mutate } = useMetrics(range)
  const { data: config } = useAdminConfig()

  const totals = data?.totals
  const activePages = config?.pages.filter((page) => page.active).length ?? 0
  const activeRedirectors = config?.redirectors.filter((redirector) => redirector.active).length ?? 0

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display hidden text-3xl font-bold lg:block">Visão geral</h2>
          <p className="text-sm text-ink/60 lg:mt-1">Resumo de tudo que acontece no site, atualizado sozinho.</p>
        </div>
        <div className="flex items-center gap-2">
          <RangeTabs value={range} onChange={setRange} />
          <button
            type="button"
            onClick={() => mutate()}
            aria-label="Atualizar números"
            className="clay-btn-soft clay-btn-icon"
          >
            <RefreshCw className={isValidating ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
          </button>
        </div>
      </div>

      {error ? <ErrorNote>{error.message}</ErrorNote> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Kpi icon={Users} label="Acessos nos links" value={totals ? formatInt(totals.visits) : "—"} sub="Passaram pelos redirecionadores" />
        <Kpi icon={Eye} label="Visualizações" value={totals ? formatInt(totals.views) : "—"} sub="Páginas de venda abertas" />
        <Kpi
          icon={MousePointerClick}
          label="Cliques em comprar"
          value={totals ? formatInt(totals.clicks) : "—"}
          sub={totals ? `${formatPct(totals.clicks, totals.views)} das visualizações` : undefined}
        />
        <Kpi
          icon={ShoppingCart}
          label="Checkouts iniciados"
          value={totals ? formatInt(totals.checkouts) : "—"}
          sub={totals ? `${formatPct(totals.checkouts, totals.clicks)} dos cliques` : undefined}
        />
        <Kpi
          icon={BadgeDollarSign}
          label="Vendas"
          value={totals ? formatInt(totals.sales) : "—"}
          sub={totals ? `${formatPct(totals.sales, totals.views)} de conversão` : undefined}
          accent="honey"
        />
        <Kpi
          icon={BadgeDollarSign}
          label="Faturamento"
          value={totals ? formatUsd(totals.revenueUsd) : "—"}
          sub="Convertido para dólar"
          accent="honey"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Acessos e vendas" description="Como o movimento evoluiu no período.">
          {isLoading ? <div className="clay-inset h-64 animate-pulse" /> : <ActivityChart series={data?.series ?? []} />}
        </Panel>
        <Panel title="Funil de conversão" description="Onde as pessoas desistem no caminho até a compra.">
          {totals ? <Funnel totals={totals} /> : <div className="clay-inset h-48 animate-pulse" />}
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Controle do site" description="Ligue, desligue e ajuste o que está no ar.">
          <div className="flex flex-col gap-3">
            <ControlLink
              href="/admin/paginas"
              icon={FileText}
              title="Páginas de venda"
              detail={config ? `${activePages} de ${config.pages.length} no ar` : "Carregando..."}
            />
            <ControlLink
              href="/admin/redirecionadores"
              icon={Shuffle}
              title="Redirecionadores"
              detail={config ? `${activeRedirectors} de ${config.redirectors.length} ativos` : "Carregando..."}
            />
          </div>
        </Panel>
        <Panel title="Últimas vendas" description="As compras mais recentes aprovadas.">
          <RecentSales sales={data?.recentSales.slice(0, 5) ?? []} />
        </Panel>
      </div>
    </div>
  )
}

function ControlLink({
  href,
  icon: Icon,
  title,
  detail,
}: {
  href: string
  icon: typeof FileText
  title: string
  detail: string
}) {
  return (
    <Link href={href} className="clay-btn-soft !min-h-16 w-full justify-between gap-3 !px-4 text-left">
      <span className="flex items-center gap-3">
        <span className="clay-chip">
          <Icon className="size-[18px] text-jade" aria-hidden="true" />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="font-semibold">{title}</span>
          <span className="text-sm font-normal text-ink/60">{detail}</span>
        </span>
      </span>
      <ArrowRight className="size-4 text-ink/50" aria-hidden="true" />
    </Link>
  )
}
