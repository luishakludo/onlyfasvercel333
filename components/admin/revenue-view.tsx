"use client"

import { useMemo, useState } from "react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { BadgeDollarSign, CalendarCheck, Receipt, RefreshCw, Trophy } from "lucide-react"
import type { MetricsRange } from "@/lib/admin/types"
import { EmptyNote, ErrorNote } from "./clay"
import { countryName, formatInt, formatUsd } from "./format"
import { Kpi, Panel, RangeTabs, RecentSales } from "./metric-parts"
import { useMetrics } from "./use-admin-data"

function RevenueChart({ series }: { series: { label: string; faturamento: number }[] }) {
  if (!series.some((point) => point.faturamento > 0)) return <EmptyNote>Ainda não há faturamento neste período.</EmptyNote>

  return (
    <div className="h-64 w-full" role="img" aria-label="Gráfico de faturamento em dólar ao longo do período">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="admin-faturamento" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d9992e" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#d9992e" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(42,38,32,0.08)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={24}
            tick={{ fontSize: 12, fill: "rgba(42,38,32,0.6)" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => `$${value}`}
            tick={{ fontSize: 12, fill: "rgba(42,38,32,0.6)" }}
          />
          <Tooltip
            formatter={(value: number) => [formatUsd(value), "Faturamento"]}
            contentStyle={{
              background: "#fcfaf5",
              border: "1px solid rgba(255,255,255,0.8)",
              borderRadius: 14,
              boxShadow: "0 8px 16px -8px rgba(70,55,30,0.35)",
              fontSize: 14,
            }}
          />
          <Area type="monotone" dataKey="faturamento" stroke="#d9992e" strokeWidth={2.5} fill="url(#admin-faturamento)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

function ShareList({
  rows,
  emptyText,
}: {
  rows: { key: string; label: string; sub: string; value: number }[]
  emptyText: string
}) {
  if (rows.length === 0) return <EmptyNote>{emptyText}</EmptyNote>
  const top = Math.max(...rows.map((row) => row.value), 1)

  return (
    <ul className="flex flex-col gap-4">
      {rows.map((row) => (
        <li key={row.key} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold">{row.label}</p>
              <p className="truncate text-sm text-ink/55">{row.sub}</p>
            </div>
            <p className="shrink-0 font-bold tabular-nums text-jade">{formatUsd(row.value)}</p>
          </div>
          <div className="clay-bar honey">
            <span style={{ width: `${(row.value / top) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function RevenueView() {
  const [range, setRange] = useState<MetricsRange>("30d")
  const { data, error, isLoading, isValidating, mutate } = useMetrics(range)
  const totals = data?.totals

  const average = totals && totals.sales > 0 ? totals.revenueUsd / totals.sales : 0

  const bestPeriod = useMemo(() => {
    const series = data?.series ?? []
    return series.reduce<{ label: string; faturamento: number } | null>(
      (best, point) => (point.faturamento > (best?.faturamento ?? 0) ? point : best),
      null,
    )
  }, [data])

  const pageRows = useMemo(
    () =>
      (data?.pages ?? [])
        .filter((page) => page.revenueUsd > 0)
        .map((page) => ({
          key: page.slug,
          label: page.name,
          sub: `${formatInt(page.sales)} ${page.sales === 1 ? "venda" : "vendas"}`,
          value: page.revenueUsd,
        })),
    [data],
  )

  const countryRows = useMemo(
    () =>
      (data?.countries ?? [])
        .filter((country) => country.faturamento > 0)
        .sort((a, b) => b.faturamento - a.faturamento)
        .slice(0, 6)
        .map((country) => ({
          key: country.country,
          label: countryName(country.country),
          sub: `${formatInt(country.vendas)} ${country.vendas === 1 ? "venda" : "vendas"}`,
          value: country.faturamento,
        })),
    [data],
  )

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display hidden text-3xl font-bold lg:block">Faturamento</h2>
          <p className="text-sm text-ink/60 lg:mt-1">Quanto o site faturou, tudo somado em dólar.</p>
        </div>
        <div className="flex items-center gap-2">
          <RangeTabs value={range} onChange={setRange} />
          <button type="button" onClick={() => mutate()} aria-label="Atualizar números" className="clay-btn-soft clay-btn-icon">
            <RefreshCw className={isValidating ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
          </button>
        </div>
      </div>

      {error ? <ErrorNote>{error.message}</ErrorNote> : null}

      <section className="clay flex flex-col gap-3 p-5 sm:p-6" aria-label="Faturamento total">
        <div className="flex items-center gap-3">
          <span className="clay-chip shrink-0">
            <BadgeDollarSign className="size-[18px] text-honey" aria-hidden="true" />
          </span>
          <p className="text-sm font-semibold text-ink/65">Faturamento total</p>
        </div>
        <p className="font-display text-5xl leading-none font-bold tabular-nums text-balance sm:text-6xl">
          {totals ? formatUsd(totals.revenueUsd) : "—"}
        </p>
        <p className="text-sm text-ink/60">
          {totals ? `${formatInt(totals.sales)} ${totals.sales === 1 ? "venda aprovada" : "vendas aprovadas"} no período` : "Carregando..."}
        </p>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Kpi icon={Receipt} label="Ticket médio" value={totals ? formatUsd(average) : "—"} sub="Por venda" accent="honey" />
        <Kpi
          icon={CalendarCheck}
          label="Melhor período"
          value={bestPeriod ? formatUsd(bestPeriod.faturamento) : "—"}
          sub={bestPeriod ? `Em ${bestPeriod.label}` : "Sem vendas ainda"}
          accent="honey"
        />
        <Kpi
          icon={Trophy}
          label="Melhor página"
          value={pageRows[0]?.label ?? "—"}
          sub={pageRows[0] ? formatUsd(pageRows[0].value) : "Sem vendas ainda"}
        />
      </div>

      <Panel title="Faturamento no tempo" description="Quanto entrou em dólar ao longo do período.">
        {isLoading ? <div className="clay-inset h-64 animate-pulse" /> : <RevenueChart series={data?.series ?? []} />}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Por página de venda" description="Qual página mais fatura.">
          <ShareList rows={pageRows} emptyText="Nenhuma página vendeu neste período." />
        </Panel>
        <Panel title="Por país" description="De onde vem o dinheiro.">
          <ShareList rows={countryRows} emptyText="Nenhuma venda por país neste período." />
        </Panel>
      </div>

      <Panel title="Últimas vendas" description="As compras mais recentes aprovadas.">
        <RecentSales sales={data?.recentSales ?? []} inUsd />
      </Panel>
    </div>
  )
}
