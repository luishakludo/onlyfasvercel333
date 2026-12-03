"use client"

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MetricsRange, MetricsResponse } from "@/lib/admin/types"
import { formatDateTime, formatInt, formatMoney, formatPct, countryName } from "./format"
import { EmptyNote, Segmented } from "./clay"

export const RANGE_OPTIONS: { value: MetricsRange; label: string }[] = [
  { value: "today", label: "Hoje" },
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" },
  { value: "all", label: "Tudo" },
]

export function RangeTabs({ value, onChange }: { value: MetricsRange; onChange: (next: MetricsRange) => void }) {
  return <Segmented label="Período" value={value} options={RANGE_OPTIONS} onChange={onChange} />
}

export type Tone = "jade" | "honey"

const compactFormatter = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 })
export const compactNumber = (value: number) => compactFormatter.format(value)

/**
 * Cartão de número. `value` nulo mostra um esqueleto enquanto carrega.
 * `hero` deixa o cartão maior e com um toque de cor, para os números principais.
 */
export function Kpi({
  icon: Icon,
  label,
  value,
  sub,
  accent = "jade",
  hero,
  className,
}: {
  icon: LucideIcon
  label: string
  value: string | null
  sub?: string
  accent?: Tone
  hero?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        "admin-rise flex min-w-0 flex-col",
        hero ? `clay clay-hero clay-hero-${accent} gap-4 p-5` : "clay gap-3 p-4",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <span className={cn("clay-chip shrink-0", `clay-chip-${accent}`)}>
          <Icon className={cn("size-[18px]", accent === "honey" ? "text-honey" : "text-jade")} aria-hidden="true" />
        </span>
        <p className="text-sm leading-tight font-semibold text-ink/65 text-balance">{label}</p>
      </div>
      <div className="flex flex-col gap-1">
        {value === null ? (
          <span className={cn("clay-inset block animate-pulse", hero ? "h-10 w-36" : "h-8 w-24")} aria-hidden="true" />
        ) : (
          <p
            className={cn(
              "font-display truncate leading-none font-bold tabular-nums",
              hero ? "text-[34px] sm:text-4xl" : "text-[26px]",
            )}
          >
            {value}
          </p>
        )}
        <p className="min-h-5 text-sm text-ink/55 text-pretty">{sub ?? ""}</p>
      </div>
    </div>
  )
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("clay admin-rise flex min-w-0 flex-col gap-4 p-4 sm:p-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          {description ? <p className="text-sm text-ink/60 text-pretty">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

type TooltipPayload = { name?: string | number; value?: number | string; color?: string }

export function ChartTooltip({
  active,
  payload,
  label,
  formatValue = formatInt,
}: {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string | number
  formatValue?: (value: number) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="clay flex min-w-36 flex-col gap-1.5 px-3.5 py-3">
      <p className="text-sm font-semibold text-ink/60">{label}</p>
      {payload.map((item) => (
        <div key={String(item.name)} className="flex items-center justify-between gap-4 text-sm">
          <span className="flex items-center gap-2 text-ink/75">
            <span className="size-2.5 rounded-full" style={{ background: item.color }} aria-hidden="true" />
            {item.name}
          </span>
          <strong className="font-bold tabular-nums">{formatValue(Number(item.value ?? 0))}</strong>
        </div>
      ))}
    </div>
  )
}

export function ChartLegend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-4">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2 text-sm font-semibold text-ink/70">
          <span className="size-2.5 rounded-full" style={{ background: item.color }} aria-hidden="true" />
          {item.label}
        </li>
      ))}
    </ul>
  )
}

const AXIS_TICK = { fontSize: 12, fill: "rgba(42,38,32,0.55)" }
export const CHART_CURSOR = { stroke: "rgba(42,38,32,0.18)", strokeDasharray: "4 4" }

export function ActivityChart({ series }: { series: MetricsResponse["series"] }) {
  const hasData = series.some((point) => point.acessos > 0 || point.vendas > 0)
  if (!hasData) return <EmptyNote>Ainda não há atividade neste período.</EmptyNote>

  return (
    <div className="flex flex-col gap-3">
      <ChartLegend
        items={[
          { label: "Acessos", color: "#2f7d69" },
          { label: "Vendas", color: "#d9992e" },
        ]}
      />
      <div className="h-64 w-full" role="img" aria-label="Gráfico de acessos e vendas ao longo do período">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="admin-acessos" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2f7d69" stopOpacity={0.32} />
                <stop offset="100%" stopColor="#2f7d69" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="admin-vendas" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d9992e" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#d9992e" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="rgba(42,38,32,0.07)" strokeDasharray="3 5" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} tick={AXIS_TICK} />
            <YAxis
              width={52}
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tickFormatter={compactNumber}
              tick={AXIS_TICK}
            />
            <Tooltip content={<ChartTooltip />} cursor={CHART_CURSOR} />
            <Area
              type="monotone"
              dataKey="acessos"
              name="Acessos"
              stroke="#2f7d69"
              strokeWidth={2.5}
              fill="url(#admin-acessos)"
              dot={false}
              activeDot={{ r: 5, strokeWidth: 2, stroke: "#fcfaf5" }}
            />
            <Area
              type="monotone"
              dataKey="vendas"
              name="Vendas"
              stroke="#d9992e"
              strokeWidth={2.5}
              fill="url(#admin-vendas)"
              dot={false}
              activeDot={{ r: 5, strokeWidth: 2, stroke: "#fcfaf5" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function Funnel({ totals }: { totals: MetricsResponse["totals"] }) {
  const steps = [
    { label: "Visualizações", value: totals.views },
    { label: "Cliques em comprar", value: totals.clicks },
    { label: "Checkouts iniciados", value: totals.checkouts },
    { label: "Vendas", value: totals.sales },
  ]
  const top = Math.max(steps[0].value, 1)

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {steps.map((step, index) => {
          const last = index === steps.length - 1
          const width = step.value > 0 ? Math.max((step.value / top) * 100, 2) : 0
          return (
            <li key={step.label} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[15px] font-semibold">{step.label}</span>
                <span className="flex items-center gap-2">
                  {index > 0 ? (
                    <span className={cn("clay-pill", last && "clay-pill-honey")}>{formatPct(step.value, steps[index - 1].value)}</span>
                  ) : null}
                  <strong className="font-display text-lg font-bold tabular-nums">{formatInt(step.value)}</strong>
                </span>
              </div>
              <div className={last ? "clay-bar honey" : "clay-bar"}>
                <span style={{ width: `${width}%` }} />
              </div>
            </li>
          )
        })}
      </ul>
      <p className="text-sm text-ink/55 text-pretty">A porcentagem mostra quanto da etapa anterior chegou até aqui.</p>
    </div>
  )
}

export function RecentSales({ sales, inUsd = false }: { sales: MetricsResponse["recentSales"]; inUsd?: boolean }) {
  if (sales.length === 0) return <EmptyNote>Nenhuma venda registrada neste período.</EmptyNote>
  return (
    <ul className="flex flex-col gap-2">
      {sales.map((sale, index) => (
        <li key={`${sale.t}-${index}`} className="clay-inset flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold">{sale.target}</p>
            <p className="truncate text-sm text-ink/60">
              {formatDateTime(sale.t)} · {countryName(sale.country)}
            </p>
          </div>
          <p className="shrink-0 font-bold tabular-nums text-jade">
            {inUsd ? formatMoney(sale.amountUsd, "USD") : formatMoney(sale.amount, sale.currency)}
          </p>
        </li>
      ))}
    </ul>
  )
}
