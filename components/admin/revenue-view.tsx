"use client"

import { useMemo, useState } from "react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { BadgeDollarSign, CalendarCheck, Landmark, Receipt, RefreshCw, Trophy } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MetricsRange } from "@/lib/admin/types"
import { EmptyNote, ErrorNote, Segmented } from "./clay"
import { Flag } from "./flag"
import { countryName, formatDateTime, formatInt, formatMoney, formatPct, formatUsd } from "./format"
import {
  CHART_CURSOR,
  ChartTooltip,
  Panel,
  RangeTabs,
  RankBadge,
  RankRow,
  RecentSales,
  SaleList,
  SummaryCard,
  compactNumber,
} from "./metric-parts"
import { useMetrics } from "./use-admin-data"

type Source = "stripe" | "shark"
type Ranking = "paises" | "paginas"

const SOURCE_OPTIONS: { value: Source; label: string }[] = [
  { value: "stripe", label: "Stripe" },
  { value: "shark", label: "Shark" },
]

const RANKING_OPTIONS: { value: Ranking; label: string }[] = [
  { value: "paises", label: "Países" },
  { value: "paginas", label: "Páginas" },
]

const SOURCE_CHART = {
  stripe: {
    dataKey: "faturamento",
    color: "#d9992e",
    currency: "USD",
    name: "Stripe",
    emptyText: "Ainda não há faturamento da Stripe neste período.",
  },
  shark: {
    dataKey: "shark",
    color: "#2f7d69",
    currency: "BRL",
    name: "Shark",
    emptyText: "Ainda não há faturamento da Shark neste período.",
  },
} as const

type Point = { label: string; faturamento: number; shark: number }

function RevenueChart({ series, source }: { series: Point[]; source: Source }) {
  const { dataKey, color, currency, name, emptyText } = SOURCE_CHART[source]
  if (!series.some((point) => point[dataKey] > 0)) return <EmptyNote>{emptyText}</EmptyNote>
  const gradientId = `admin-${dataKey}`
  const symbol = currency === "USD" ? "$" : "R$"

  return (
    <div className="h-56 w-full" role="img" aria-label={`Gráfico de faturamento em ${currency === "USD" ? "dólar" : "real"} ao longo do período`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.4} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(42,38,32,0.07)" strokeDasharray="3 5" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={28}
            tick={{ fontSize: 12, fill: "rgba(42,38,32,0.55)" }}
          />
          <YAxis
            width={56}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => `${symbol}${compactNumber(value)}`}
            tick={{ fontSize: 12, fill: "rgba(42,38,32,0.55)" }}
          />
          <Tooltip content={<ChartTooltip formatValue={(value) => formatMoney(value, currency)} />} cursor={CHART_CURSOR} />
          <Area
            type="monotone"
            dataKey={dataKey}
            name={name}
            stroke={color}
            strokeWidth={2.5}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "#fcfaf5" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

type Row = { key: string; lead: React.ReactNode; title: string; sub: string; value: number }

function RankList({ rows, total, emptyText }: { rows: Row[]; total: number; emptyText: string }) {
  if (rows.length === 0) return <EmptyNote>{emptyText}</EmptyNote>
  const top = Math.max(...rows.map((row) => row.value), 1)

  return (
    <ul className="flex flex-col gap-3.5">
      {rows.map((row) => (
        <RankRow
          key={row.key}
          lead={row.lead}
          title={row.title}
          sub={`${row.sub} · ${formatPct(row.value, total)}`}
          value={formatUsd(row.value)}
          share={(row.value / top) * 100}
        />
      ))}
    </ul>
  )
}

const salesLabel = (count: number) => `${formatInt(count)} ${count === 1 ? "venda" : "vendas"}`

export function RevenueView() {
  const [range, setRange] = useState<MetricsRange>("30d")
  const [chartSource, setChartSource] = useState<Source>("stripe")
  const [salesSource, setSalesSource] = useState<Source>("stripe")
  const [ranking, setRanking] = useState<Ranking>("paises")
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

  const pageRows = useMemo<Row[]>(
    () =>
      (data?.pages ?? [])
        .filter((page) => page.revenueUsd > 0)
        .sort((a, b) => b.revenueUsd - a.revenueUsd)
        .map((page, index) => ({
          key: page.slug,
          lead: <RankBadge position={index + 1} />,
          title: page.name,
          sub: salesLabel(page.sales),
          value: page.revenueUsd,
        })),
    [data],
  )

  const countryRows = useMemo<Row[]>(
    () =>
      (data?.countries ?? [])
        .filter((country) => country.faturamento > 0)
        .sort((a, b) => b.faturamento - a.faturamento)
        .slice(0, 8)
        .map((country) => ({
          key: country.country,
          lead: <Flag code={country.country} />,
          title: countryName(country.country),
          sub: salesLabel(country.vendas),
          value: country.faturamento,
        })),
    [data],
  )

  const sharkSales = useMemo(
    () =>
      (data?.recentShark ?? []).map((sale, index) => ({
        key: `${sale.t}-${index}`,
        title: sale.plan || "Shark",
        date: formatDateTime(sale.t),
        country: "BR",
        amount: formatMoney(sale.amount, sale.currency),
      })),
    [data],
  )

  const series = data?.series ?? []
  const total = totals?.revenueUsd ?? 0

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display hidden text-3xl font-bold lg:block">Faturamento</h2>
          <p className="text-sm text-ink/60 lg:mt-1">Stripe (dólar, fora do país) e Shark (real, Brasil) separados.</p>
        </div>
        <div className="flex items-center gap-2">
          <RangeTabs value={range} onChange={setRange} />
          <button type="button" onClick={() => mutate()} aria-label="Atualizar números" className="clay-btn-soft clay-btn-icon">
            <RefreshCw className={isValidating ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
          </button>
        </div>
      </div>

      {error ? <ErrorNote>{error.message}</ErrorNote> : null}

      <SummaryCard
        statsClassName="grid-cols-3"
        lead={[
          {
            icon: BadgeDollarSign,
            tone: "honey",
            label: "Stripe",
            value: totals ? formatUsd(totals.revenueUsd) : null,
            sub: totals ? `${salesLabel(totals.sales)} · dólar` : undefined,
          },
          {
            icon: Landmark,
            tone: "jade",
            label: "Shark",
            value: totals ? formatMoney(totals.sharkRevenueBrl, "BRL") : null,
            sub: totals ? `${salesLabel(totals.sharkSales)} · real` : undefined,
          },
        ]}
        stats={[
          {
            icon: Receipt,
            label: "Ticket médio",
            value: totals ? formatUsd(average) : null,
          },
          {
            icon: CalendarCheck,
            label: "Pico",
            value: totals ? (bestPeriod ? formatUsd(bestPeriod.faturamento) : "—") : null,
            sub: bestPeriod?.label,
          },
          {
            icon: Trophy,
            label: "Top página",
            value: totals ? (pageRows[0]?.title ?? "—") : null,
          },
        ]}
      />

      <Panel
        title="Evolução"
        description={chartSource === "stripe" ? "Quanto entrou em dólar." : "Quanto entrou em real, vindo da Shark."}
        action={<Segmented label="Origem do gráfico" value={chartSource} options={SOURCE_OPTIONS} onChange={setChartSource} />}
      >
        {isLoading ? <div className="clay-inset h-56 animate-pulse" /> : <RevenueChart series={series} source={chartSource} />}
      </Panel>

      <div className="flex flex-col gap-4">
        <div className="lg:hidden">
          <Segmented label="Ranking" value={ranking} options={RANKING_OPTIONS} onChange={setRanking} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={cn("min-w-0 [&>*]:h-full", ranking !== "paises" && "hidden lg:block")}>
            <Panel title="Por país" description="De onde vem o dinheiro da Stripe.">
              <RankList rows={countryRows} total={total} emptyText="Nenhuma venda por país neste período." />
            </Panel>
          </div>
          <div className={cn("min-w-0 [&>*]:h-full", ranking !== "paginas" && "hidden lg:block")}>
            <Panel title="Por página de venda" description="Qual página mais fatura na Stripe.">
              <RankList rows={pageRows} total={total} emptyText="Nenhuma página vendeu neste período." />
            </Panel>
          </div>
        </div>
      </div>

      <Panel
        title="Últimas vendas"
        description={salesSource === "stripe" ? "As compras mais recentes na Stripe." : "Chegam pelo webhook da Shark."}
        action={<Segmented label="Origem das vendas" value={salesSource} options={SOURCE_OPTIONS} onChange={setSalesSource} />}
      >
        {salesSource === "stripe" ? (
          <RecentSales sales={data?.recentSales ?? []} inUsd />
        ) : (
          <SaleList sales={sharkSales} emptyText="Nenhuma venda da Shark neste período." />
        )}
      </Panel>
    </div>
  )
}
