"use client"

import { useMemo, useState } from "react"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { BadgeDollarSign, CalendarCheck, Landmark, Receipt, RefreshCw, Trophy } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MetricsRange } from "@/lib/admin/types"
import { EmptyNote, ErrorNote, Segmented } from "./clay"
import { countryName, formatDateTime, formatInt, formatMoney, formatUsd } from "./format"
import { CHART_CURSOR, ChartTooltip, Kpi, Panel, RangeTabs, RecentSales, compactNumber, type Tone } from "./metric-parts"
import { useMetrics } from "./use-admin-data"

type Source = "stripe" | "shark"

const SOURCE_OPTIONS: { value: Source; label: string }[] = [
  { value: "stripe", label: "Stripe" },
  { value: "shark", label: "Shark" },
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
    <div className="h-64 w-full" role="img" aria-label={`Gráfico de faturamento em ${currency === "USD" ? "dólar" : "real"} ao longo do período`}>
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
            width={52}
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
        <li key={row.key} className="flex flex-col gap-2">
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

function SourceCard({
  icon: Icon,
  tone,
  label,
  hint,
  value,
  sales,
}: {
  icon: typeof BadgeDollarSign
  tone: Tone
  label: string
  hint: string
  value: string | null
  sales: string | null
}) {
  return (
    <section className={cn("clay clay-hero admin-rise flex min-w-0 flex-col gap-4 p-5 sm:p-6", `clay-hero-${tone}`)} aria-label={label}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={cn("clay-chip shrink-0", `clay-chip-${tone}`)}>
            <Icon className={tone === "honey" ? "size-[18px] text-honey" : "size-[18px] text-jade"} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-lg leading-tight font-bold">{label}</p>
            <p className="text-sm text-ink/60">{hint}</p>
          </div>
        </div>
        {sales ? <span className={cn("clay-pill", `clay-pill-${tone}`)}>{sales}</span> : null}
      </div>
      {value === null ? (
        <span className="clay-inset block h-12 w-48 animate-pulse" aria-hidden="true" />
      ) : (
        <p className="font-display text-[38px] leading-none font-bold tabular-nums text-balance sm:text-5xl">{value}</p>
      )}
    </section>
  )
}

function SharkSales({ sales }: { sales: { t: string; plan: string; amount: number; currency: string }[] }) {
  if (sales.length === 0) return <EmptyNote>Nenhuma venda da Shark neste período.</EmptyNote>
  return (
    <ul className="flex flex-col gap-2">
      {sales.map((sale, index) => (
        <li key={`${sale.t}-${index}`} className="clay-inset flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold">{sale.plan || "Shark"}</p>
            <p className="truncate text-sm text-ink/60">{formatDateTime(sale.t)} · Brasil</p>
          </div>
          <p className="shrink-0 font-bold tabular-nums text-jade">{formatMoney(sale.amount, sale.currency)}</p>
        </li>
      ))}
    </ul>
  )
}

const salesLabel = (count: number) => `${formatInt(count)} ${count === 1 ? "venda" : "vendas"}`

export function RevenueView() {
  const [range, setRange] = useState<MetricsRange>("30d")
  const [chartSource, setChartSource] = useState<Source>("stripe")
  const [salesSource, setSalesSource] = useState<Source>("stripe")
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
          sub: salesLabel(page.sales),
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
          sub: salesLabel(country.vendas),
          value: country.faturamento,
        })),
    [data],
  )

  const series = data?.series ?? []

  return (
    <div className="flex flex-col gap-5">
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

      <div className="grid gap-3 sm:grid-cols-2">
        <SourceCard
          icon={BadgeDollarSign}
          tone="honey"
          label="Stripe"
          hint="Fora do país, em dólar"
          value={totals ? formatUsd(totals.revenueUsd) : null}
          sales={totals ? salesLabel(totals.sales) : null}
        />
        <SourceCard
          icon={Landmark}
          tone="jade"
          label="Shark"
          hint="Brasil, em real"
          value={totals ? formatMoney(totals.sharkRevenueBrl, "BRL") : null}
          sales={totals ? salesLabel(totals.sharkSales) : null}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Kpi
          icon={Receipt}
          label="Ticket médio Stripe"
          value={totals ? formatUsd(average) : null}
          sub="Por venda"
          accent="honey"
          className="col-span-2 lg:col-span-1"
        />
        <Kpi
          icon={CalendarCheck}
          label="Melhor período"
          value={totals ? (bestPeriod ? formatUsd(bestPeriod.faturamento) : "—") : null}
          sub={bestPeriod ? `Stripe, em ${bestPeriod.label}` : "Sem vendas ainda"}
          accent="honey"
        />
        <Kpi
          icon={Trophy}
          label="Melhor página"
          value={totals ? (pageRows[0]?.label ?? "—") : null}
          sub={pageRows[0] ? formatUsd(pageRows[0].value) : "Sem vendas ainda"}
        />
      </div>

      <Panel
        title="Evolução do faturamento"
        description={chartSource === "stripe" ? "Quanto entrou em dólar ao longo do período." : "Quanto entrou em real, vindo da Shark."}
        action={<Segmented label="Origem do gráfico" value={chartSource} options={SOURCE_OPTIONS} onChange={setChartSource} />}
      >
        {isLoading ? <div className="clay-inset h-64 animate-pulse" /> : <RevenueChart series={series} source={chartSource} />}
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Por página de venda" description="Qual página mais fatura na Stripe.">
          <ShareList rows={pageRows} emptyText="Nenhuma página vendeu neste período." />
        </Panel>
        <Panel title="Por país" description="De onde vem o dinheiro da Stripe.">
          <ShareList rows={countryRows} emptyText="Nenhuma venda por país neste período." />
        </Panel>
      </div>

      <Panel
        title="Últimas vendas"
        description={salesSource === "stripe" ? "As compras mais recentes aprovadas na Stripe." : "Chegam pelo webhook da Shark."}
        action={<Segmented label="Origem das vendas" value={salesSource} options={SOURCE_OPTIONS} onChange={setSalesSource} />}
      >
        {salesSource === "stripe" ? <RecentSales sales={data?.recentSales ?? []} inUsd /> : <SharkSales sales={data?.recentShark ?? []} />}
      </Panel>
    </div>
  )
}
