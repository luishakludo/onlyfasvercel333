"use client"

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import type { LucideIcon } from "lucide-react"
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

export function Kpi({
  icon: Icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: LucideIcon
  label: string
  value: string
  sub?: string
  accent?: "jade" | "honey"
}) {
  return (
    <div className="clay flex min-w-0 flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <span className="clay-chip shrink-0">
          <Icon className={accent === "honey" ? "size-[18px] text-honey" : "size-[18px] text-jade"} aria-hidden="true" />
        </span>
        <p className="text-sm font-semibold text-ink/65 text-balance">{label}</p>
      </div>
      <div className="flex flex-col gap-0.5">
        <p className="font-display truncate text-[28px] leading-none font-bold tabular-nums">{value}</p>
        {sub ? <p className="text-sm text-ink/55">{sub}</p> : <p className="text-sm text-transparent select-none">.</p>}
      </div>
    </div>
  )
}

export function Panel({
  title,
  description,
  action,
  children,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="clay flex min-w-0 flex-col gap-4 p-4 sm:p-5">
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

export function ActivityChart({ series }: { series: MetricsResponse["series"] }) {
  const hasData = series.some((point) => point.acessos > 0 || point.vendas > 0)
  if (!hasData) return <EmptyNote>Ainda não há atividade neste período.</EmptyNote>

  return (
    <div className="h-64 w-full" role="img" aria-label="Gráfico de acessos e vendas ao longo do período">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="admin-acessos" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2f7d69" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#2f7d69" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="admin-vendas" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d9992e" stopOpacity={0.4} />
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
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "rgba(42,38,32,0.6)" }} />
          <Tooltip
            contentStyle={{
              background: "#fcfaf5",
              border: "1px solid rgba(255,255,255,0.8)",
              borderRadius: 14,
              boxShadow: "0 8px 16px -8px rgba(70,55,30,0.35)",
              fontSize: 14,
            }}
          />
          <Area type="monotone" dataKey="acessos" name="Acessos" stroke="#2f7d69" strokeWidth={2.5} fill="url(#admin-acessos)" />
          <Area type="monotone" dataKey="vendas" name="Vendas" stroke="#d9992e" strokeWidth={2.5} fill="url(#admin-vendas)" />
        </AreaChart>
      </ResponsiveContainer>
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
    <ul className="flex flex-col gap-4">
      {steps.map((step, index) => (
        <li key={step.label} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-semibold">{step.label}</span>
            <span className="tabular-nums text-ink/65">
              <strong className="font-bold text-ink">{formatInt(step.value)}</strong>
              {index > 0 ? ` · ${formatPct(step.value, steps[index - 1].value)} da etapa anterior` : ""}
            </span>
          </div>
          <div className={index === steps.length - 1 ? "clay-bar honey" : "clay-bar"}>
            <span style={{ width: `${Math.max((step.value / top) * 100, 0)}%` }} />
          </div>
        </li>
      ))}
    </ul>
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
          <p className="shrink-0 font-bold tabular-nums text-jade">{inUsd ? formatMoney(sale.amountUsd, "USD") : formatMoney(sale.amount, sale.currency)}</p>
        </li>
      ))}
    </ul>
  )
}
