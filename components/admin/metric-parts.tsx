"use client"

import { useState } from "react"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { ChevronDown, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MetricsResponse } from "@/lib/admin/types"
import { formatDateTime, formatInt, formatMoney, formatPct, countryName } from "./format"
import { EmptyNote } from "./clay"
import { Flag } from "./flag"

export { PeriodPicker } from "./period-picker"

export function HoursChart({
  data,
  dataKey,
  name,
  color,
  formatValue = formatInt,
}: {
  data: MetricsResponse["hours"]
  dataKey: "acessos" | "vendas" | "faturamento"
  name: string
  color: string
  formatValue?: (value: number) => string
}) {
  if (!data.some((point) => point[dataKey] > 0)) return <EmptyNote>Ainda não há dados por horário neste período.</EmptyNote>
  const rows = data.map((point) => ({ ...point, label: `${point.hour}h` }))
  return (
    <div className="h-48 w-full" role="img" aria-label={`Gráfico de ${name.toLowerCase()} por horário do dia`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="rgba(42,38,32,0.07)" strokeDasharray="3 5" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} interval={3} tick={{ fontSize: 12, fill: "rgba(42,38,32,0.55)" }} />
          <YAxis width={44} allowDecimals={false} tickLine={false} axisLine={false} tickFormatter={compactNumber} tick={{ fontSize: 12, fill: "rgba(42,38,32,0.55)" }} />
          <Tooltip content={<ChartTooltip formatValue={formatValue} />} cursor={{ fill: "rgba(42,38,32,0.05)" }} />
          <Bar dataKey={dataKey} name={name} fill={color} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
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

export function ActivityChart({
  series,
  variant = "activity",
  hourly = false,
}: {
  series: Pick<MetricsResponse["series"][number], "label" | "acessos" | "vendas">[]
  variant?: "activity" | "revenue"
  hourly?: boolean
}) {
  const revenue = variant === "revenue"
  const hasData = series.some((point) => point.acessos > 0 || point.vendas > 0)
  if (!hasData) return <EmptyNote>Ainda não há atividade neste período.</EmptyNote>

  return (
    <div className="flex flex-col gap-3">
      <ChartLegend
        items={
          revenue
            ? [{ label: hourly ? "Faturamento por hora" : "Faturamento por dia", color: "#d9992e" }]
            : [
                { label: "Acessos", color: "#2f7d69" },
                { label: "Vendas", color: "#d9992e" },
              ]
        }
      />
      <div className="h-64 w-full" role="img" aria-label="Gráfico ao longo do período">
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
              width={56}
              allowDecimals={revenue}
              tickLine={false}
              axisLine={false}
              tickFormatter={revenue ? (value: number) => `$${compactNumber(value)}` : compactNumber}
              tick={AXIS_TICK}
            />
            <Tooltip content={<ChartTooltip formatValue={revenue ? (value) => formatMoney(value, "USD") : formatInt} />} cursor={CHART_CURSOR} />
            {revenue ? null : (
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
            )}
            <Area
              type="monotone"
              dataKey="vendas"
              name={revenue ? "Faturamento" : "Vendas"}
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

export type SummaryLead = {
  icon: LucideIcon
  tone: Tone
  label: string
  value: string | null
  sub?: string
}

export type SummaryStat = {
  icon: LucideIcon
  label: string
  value: string | null
  sub?: string
}

function LeadItem({ item, single }: { item: SummaryLead; single: boolean }) {
  const Icon = item.icon
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <span className={cn("clay-chip shrink-0", `clay-chip-${item.tone}`)}>
          <Icon className={cn("size-[18px]", item.tone === "honey" ? "text-honey" : "text-jade")} aria-hidden="true" />
        </span>
        <p className="font-display min-w-0 truncate text-base font-bold">{item.label}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        {item.value === null ? (
          <span className="clay-inset block h-9 w-32 animate-pulse" aria-hidden="true" />
        ) : (
          <p
            className={cn(
              "font-display truncate leading-none font-bold tabular-nums",
              single ? "text-[34px] sm:text-4xl" : "text-2xl sm:text-[32px]",
            )}
          >
            {item.value}
          </p>
        )}
        {item.sub ? <p className="truncate text-sm text-ink/55">{item.sub}</p> : null}
      </div>
    </div>
  )
}

function StatItem({ stat }: { stat: SummaryStat }) {
  const Icon = stat.icon
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="flex items-center gap-1.5 text-sm text-ink/60">
        <Icon className="hidden size-3.5 shrink-0 sm:block" aria-hidden="true" />
        <span className="truncate">{stat.label}</span>
      </p>
      {stat.value === null ? (
        <span className="clay-inset block h-6 w-16 animate-pulse" aria-hidden="true" />
      ) : (
        <p className="font-display truncate text-xl leading-tight font-bold tabular-nums">{stat.value}</p>
      )}
      {stat.sub ? <p className="truncate text-sm text-ink/50">{stat.sub}</p> : null}
    </div>
  )
}

/**
 * Resumo em um cartão só: números principais no topo e, abaixo, os
 * secundários em grade. Substitui uma pilha de cartões soltos.
 */
export function SummaryCard({
  lead,
  stats,
  statsClassName = "grid-cols-2",
}: {
  lead: SummaryLead[]
  stats: SummaryStat[]
  statsClassName?: string
}) {
  const single = lead.length === 1
  return (
    <section className="clay admin-rise flex min-w-0 flex-col gap-4 p-4 sm:p-5">
      <div className={cn("grid gap-4", single ? "grid-cols-1" : "grid-cols-2")}>
        {lead.map((item, index) => (
          <div key={item.label} className={cn("min-w-0", index > 0 && "border-l border-ink/10 pl-4")}>
            <LeadItem item={item} single={single} />
          </div>
        ))}
      </div>
      <div className={cn("grid gap-x-4 gap-y-4 border-t border-ink/10 pt-4", statsClassName)}>
        {stats.map((stat) => (
          <StatItem key={stat.label} stat={stat} />
        ))}
      </div>
    </section>
  )
}

/** Linha de ranking: marcador à esquerda, nome, valor e uma barra fina de proporção. */
export function RankRow({
  lead,
  title,
  sub,
  value,
  share,
  tone = "honey",
}: {
  lead?: React.ReactNode
  title: string
  sub?: string
  value: string
  share: number
  tone?: Tone
}) {
  return (
    <li className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        {lead}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] leading-tight font-semibold">{title}</p>
          {sub ? <p className="truncate text-sm text-ink/55">{sub}</p> : null}
        </div>
        <p className="shrink-0 font-bold tabular-nums text-jade">{value}</p>
      </div>
      <div className={cn("clay-bar thin", tone === "honey" && "honey")}>
        <span style={{ width: `${Math.min(Math.max(share, 0), 100)}%` }} />
      </div>
    </li>
  )
}

export function RankBadge({ position }: { position: number }) {
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink/5 text-sm font-bold text-ink/60 tabular-nums">
      {position}
    </span>
  )
}

export type SaleItem = { key: string; title: string; date: string; country: string; amount: string }

/** Lista de vendas compacta, separada por linhas finas. Mostra poucas e abre o resto sob pedido. */
export function SaleList({ sales, emptyText, initial = 8 }: { sales: SaleItem[]; emptyText: string; initial?: number }) {
  const [expanded, setExpanded] = useState(false)
  if (sales.length === 0) return <EmptyNote>{emptyText}</EmptyNote>
  const visible = expanded ? sales : sales.slice(0, initial)
  const hidden = sales.length - visible.length

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-ink/10">
        {visible.map((sale) => (
          <li key={sale.key} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <Flag code={sale.country} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] leading-tight font-semibold">{sale.title}</p>
              <p className="truncate text-sm text-ink/55">
                {sale.date}
                <span className="hidden sm:inline"> · {countryName(sale.country)}</span>
              </p>
            </div>
            <p className="shrink-0 font-bold tabular-nums text-jade">{sale.amount}</p>
          </li>
        ))}
      </ul>
      {sales.length > initial ? (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          className="clay-btn-soft flex w-full items-center justify-center gap-2 py-2 text-sm font-semibold"
        >
          {expanded ? "Ver menos" : `Ver mais ${hidden}`}
          <ChevronDown className={cn("size-4 transition-transform", expanded && "rotate-180")} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}

export function RecentSales({ sales, inUsd = false }: { sales: MetricsResponse["recentSales"]; inUsd?: boolean }) {
  return (
    <SaleList
      emptyText="Nenhuma venda registrada neste período."
      sales={sales.map((sale, index) => ({
        key: `${sale.t}-${index}`,
        title: sale.ref ? `${sale.target} · via ${sale.ref}` : sale.target,
        date: formatDateTime(sale.t),
        country: sale.country,
        amount: inUsd ? formatMoney(sale.amountUsd, "USD") : formatMoney(sale.amount, sale.currency),
      }))}
    />
  )
}
