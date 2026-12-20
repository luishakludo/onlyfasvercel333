"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import useSWR from "swr"
import { BadgeDollarSign, Globe, LogOut, MousePointerClick, RefreshCw, ShoppingCart, Users } from "lucide-react"
import type { MetricsResponse, Period, RedirectorMetrics } from "@/lib/admin/types"
import { EmptyNote, ErrorNote } from "@/components/admin/clay"
import { Flag } from "@/components/admin/flag"
import { countryName, formatInt, formatPct, formatUsd } from "@/components/admin/format"
import { ActivityChart, Funnel, HoursChart, Panel, PeriodPicker, RankRow, RecentSales, SummaryCard } from "@/components/admin/metric-parts"
import { PageDetail } from "@/components/admin/page-detail"

async function fetchMetrics(url: string): Promise<MetricsResponse> {
  const res = await fetch(url, { cache: "no-store" })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? "Não foi possível carregar.")
  return data as MetricsResponse
}

function useAmabelMetrics(period: Period) {
  const params = new URLSearchParams({ range: period.range })
  if (period.range === "custom") {
    if (period.from) params.set("from", period.from)
    if (period.to) params.set("to", period.to)
  }
  return useSWR<MetricsResponse>(`/api/amabel/metrics?${params.toString()}`, fetchMetrics, {
    refreshInterval: 30000,
    keepPreviousData: true,
  })
}

const plural = (count: number, one: string, many: string) => `${formatInt(count)} ${count === 1 ? one : many}`

export function AmabelDashboard() {
  const router = useRouter()
  const [period, setPeriod] = useState<Period>({ range: "7d" })
  const { data, error, isValidating, mutate } = useAmabelMetrics(period)
  const totals = data?.totals
  const link = data?.redirectors[0]
  const countries = (data?.countries ?? []).slice(0, 8)
  const topCountry = Math.max(...countries.map((item) => item.acessos), 1)

  async function logout() {
    await fetch("/api/amabel/login", { method: "DELETE" })
    router.refresh()
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold text-balance">Suas métricas</h1>
          <p className="mt-1 text-sm text-ink/60 text-pretty">Escolha o período para ver como sua página está indo.</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={() => mutate()} aria-label="Atualizar números" className="clay-btn-soft clay-btn-icon">
            <RefreshCw className={isValidating ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
          </button>
          <button type="button" onClick={logout} aria-label="Sair" className="clay-btn-soft clay-btn-icon">
            <LogOut className="size-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <PeriodPicker value={period} onChange={setPeriod} />

      {error ? <ErrorNote>{error.message}</ErrorNote> : null}

      <SummaryCard
        statsClassName="grid-cols-3"
        lead={[
          {
            icon: BadgeDollarSign,
            tone: "honey",
            label: "Faturamento",
            value: totals ? formatUsd(totals.totalRevenueUsd) : null,
            sub: totals ? `${plural(totals.sales + totals.sharkSales, "venda", "vendas")} · tudo em dólar` : undefined,
          },
        ]}
        stats={[
          { icon: Users, label: "Acessos", value: totals ? formatInt(totals.visits + totals.views) : null },
          { icon: ShoppingCart, label: "Conversão", value: totals ? formatPct(totals.sales, totals.checkouts) : null },
          { icon: MousePointerClick, label: "Pagamentos com falha", value: totals ? formatInt(totals.paymentFailures) : null },
        ]}
      />

      {!data ? (
        <div className="clay-inset h-64 animate-pulse" />
      ) : (
        <>
          <Panel title="Movimento" description="Acessos e vendas ao longo do período.">
            <ActivityChart series={data.series} hourly={data.hourly} />
          </Panel>

          <Panel title="Do acesso à compra" description="Onde as pessoas desistem.">
            <Funnel totals={data.totals} />
          </Panel>

          {link ? <LinkCard item={link} /> : null}

          {data.detail ? <PageDetail detail={data.detail} /> : null}

          <Panel title="Horários de pico" description="Em que hora as pessoas mais entram (horário de Brasília).">
            <HoursChart data={data.hours} dataKey="acessos" name="Acessos" color="#2f7d69" />
          </Panel>

          <Panel title="De onde vêm" description="Países com mais acessos.">
            {countries.length === 0 ? (
              <EmptyNote>Sem dados de localização neste período.</EmptyNote>
            ) : (
              <ul className="flex flex-col gap-3.5">
                {countries.map((item) => (
                  <RankRow
                    key={item.country}
                    lead={<Flag code={item.country} />}
                    title={countryName(item.country)}
                    sub={plural(item.vendas, "venda", "vendas")}
                    value={`${formatInt(item.acessos)} acessos`}
                    share={(item.acessos / topCountry) * 100}
                    tone="jade"
                  />
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Últimas vendas">
            <RecentSales sales={data.recentSales} inUsd />
          </Panel>
        </>
      )}
    </main>
  )
}

function LinkCard({ item }: { item: RedirectorMetrics }) {
  const brShare = item.visits ? (item.br / item.visits) * 100 : 0
  return (
    <Panel title="Seu link de entrada" description="Pessoas que entraram pelo seu link.">
      <div className="flex items-end justify-between gap-3">
        <p className="font-display text-4xl leading-none font-bold tabular-nums">{formatInt(item.visits)}</p>
        <p className="truncate text-sm text-ink/55">{item.path}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3 text-sm text-ink/70">
          <span className="flex items-center gap-1.5">
            <Flag code="BR" className="h-4 w-6" /> {formatInt(item.br)}
          </span>
          <span className="flex items-center gap-1.5">
            <Globe className="size-4" aria-hidden="true" /> {formatInt(item.intl)}
          </span>
        </div>
        <div className="clay-bar thin">
          <span style={{ width: `${brShare}%` }} />
        </div>
      </div>
      {item.topCountries.length === 0 ? (
        <p className="text-sm text-ink/55">Sem acessos neste período.</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5" aria-label="Principais países">
          {item.topCountries.slice(0, 4).map((entry) => (
            <li key={entry.country} className="clay-inset flex items-center gap-1.5 py-1 pr-2.5 pl-2 text-sm">
              <Flag code={entry.country} className="h-3.5 w-5" />
              <strong className="tabular-nums">{formatInt(entry.count)}</strong>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
