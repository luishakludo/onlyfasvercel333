"use client"

import { useState } from "react"
import useSWR from "swr"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  ArrowsClockwise,
  ChartLineUp,
  CurrencyCircleDollar,
  Cursor,
  Eye,
  Funnel,
  GlobeHemisphereWest,
  MapPin,
  Receipt,
  ShoppingCart,
} from "@phosphor-icons/react"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { OFFER_LABELS, type MetricsRange, type MetricsResponse, type PainelConfig } from "@/lib/painel/types"
import { countryName, fetcher, int, money, pct, usd } from "./format"

const RANGE_LABELS: Record<MetricsRange, string> = { today: "Hoje", "7d": "Últimos 7 dias", "30d": "Últimos 30 dias", all: "Todo o período" }

const chartConfig = {
  acessos: { label: "Acessos", color: "#1769e0" },
  vendas: { label: "Vendas", color: "#24a166" },
} satisfies ChartConfig

type Tone = "blue" | "violet" | "cyan" | "sky" | "indigo" | "orange" | "green" | "navy"

export function MetricsDashboard() {
  const [range, setRange] = useState<MetricsRange>("today")
  const [target, setTarget] = useState("all")
  const { data: config } = useSWR<PainelConfig>("/api/painel/config", fetcher)
  const { data, error, isLoading, mutate, isValidating } = useSWR<MetricsResponse>(
    `/api/painel/metrics?range=${range}&target=${encodeURIComponent(target)}`,
    fetcher,
    { refreshInterval: 30000, keepPreviousData: true },
  )

  const t = data?.totals
  const isRedirect = target.startsWith("redirect:")
  const isPage = target.startsWith("page:")
  const hasSeries = (data?.series ?? []).some((p) => p.acessos > 0 || p.vendas > 0)

  const funnel = [
    { label: "Acessou a página", value: t?.views ?? 0 },
    { label: "Clicou em comprar", value: t?.clicks ?? 0 },
    { label: "Iniciou o checkout", value: t?.checkouts ?? 0 },
    { label: "Pagamento aprovado", value: t?.sales ?? 0 },
  ]
  const funnelMax = Math.max(1, ...funnel.map((f) => f.value))

  return (
    <div className="flex flex-col">
      <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-[#eaf2ff] px-3 py-1 text-[11px] font-bold text-[#1769e0]">
            <span className="size-1.5 rounded-full bg-[#1769e0]" />
            Dados em tempo real
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#10233f] sm:text-[30px]">Visão geral</h1>
          <p className="mt-1 text-sm text-[#7b8aa0]">Horário de Brasília. Atualiza a cada 30 segundos.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrar por página ou redirecionador"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className="analytics-select"
          >
            <option value="all">Todo o site</option>
            <optgroup label="Páginas de venda">
              {config?.pages.map((p) => (
                <option key={p.slug} value={`page:${p.slug}`}>
                  {p.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Redirecionadores">
              {config?.redirectors.map((r) => (
                <option key={r.slug} value={`redirect:${r.slug}`}>
                  {r.name}
                </option>
              ))}
            </optgroup>
          </select>
          <select
            aria-label="Período de análise"
            value={range}
            onChange={(e) => setRange(e.target.value as MetricsRange)}
            className="analytics-select"
          >
            {(Object.keys(RANGE_LABELS) as MetricsRange[]).map((r) => (
              <option key={r} value={r}>
                {RANGE_LABELS[r]}
              </option>
            ))}
          </select>
          <button type="button" onClick={() => mutate()} className="analytics-refresh" aria-label="Atualizar dados">
            <ArrowsClockwise className={isValidating ? "animate-spin" : undefined} />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-5 rounded-2xl border border-[#f5d0d4] bg-[#fff5f6] px-5 py-4 text-sm text-[#c2414f]">
          {error.message}
        </p>
      )}

      <section aria-label="Resumo" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <MetricCard label="Redirecionamentos" value={t ? int.format(t.visits) : "—"} icon={ArrowsClockwise} tone="cyan" muted={isPage} bar={t ? 1 : 0} />
        <MetricCard label="Visualizações" value={t ? int.format(t.views) : "—"} icon={Eye} tone="violet" muted={isRedirect} bar={t ? 1 : 0} />
        <MetricCard
          label="Cliques em comprar"
          value={t ? int.format(t.clicks) : "—"}
          hint={t ? `${pct(t.clicks, t.views)} das visitas` : undefined}
          icon={Cursor}
          tone="indigo"
          muted={isRedirect}
          bar={t && t.views ? t.clicks / t.views : 0}
        />
        <MetricCard label="Checkouts iniciados" value={t ? int.format(t.checkouts) : "—"} icon={ShoppingCart} tone="orange" muted={isRedirect} bar={t && t.views ? t.checkouts / t.views : 0} />
        <MetricCard
          label="Vendas aprovadas"
          value={t ? int.format(t.sales) : "—"}
          hint={t ? `${pct(t.sales, t.views)} conversão` : undefined}
          icon={ChartLineUp}
          tone="green"
          muted={isRedirect}
          bar={t && t.views ? t.sales / t.views : 0}
        />
        <MetricCard
          label="Faturamento total"
          value={t ? usd.format(t.revenueUsd) : "—"}
          hint={t && t.sales ? `${usd.format(t.revenueUsd / t.sales)} por venda` : undefined}
          icon={CurrencyCircleDollar}
          tone="navy"
          muted={isRedirect}
          bar={t && t.sales ? 1 : 0}
        />
      </section>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <section className="analytics-card p-5 sm:p-6">
          <div className="mb-6">
            <h2 className="text-base font-bold text-[#10233f]">Desempenho do negócio</h2>
            <p className="mt-1 text-xs text-[#8a98ab]">Acessos e vendas — {RANGE_LABELS[range]}</p>
          </div>
          {isLoading && !data ? (
            <div className="h-[225px] animate-pulse rounded-2xl bg-[#f1f5f9]" />
          ) : hasSeries ? (
            <ChartContainer config={chartConfig} className="h-[225px] w-full">
              <AreaChart data={data?.series ?? []} margin={{ left: -16, right: 8 }}>
                <CartesianGrid vertical={false} stroke="#edf1f6" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={16} tick={{ fill: "#8a98ab", fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: "#8a98ab", fontSize: 11 }} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area dataKey="acessos" type="monotone" stroke="var(--color-acessos)" fill="var(--color-acessos)" fillOpacity={0.12} strokeWidth={2} />
                <Area dataKey="vendas" type="monotone" stroke="var(--color-vendas)" fill="var(--color-vendas)" fillOpacity={0.2} strokeWidth={2} />
              </AreaChart>
            </ChartContainer>
          ) : (
            <div className="analytics-empty-chart">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-[#eaf2ff] text-[#1769e0]">
                <ChartLineUp weight="bold" />
              </div>
              <p className="mt-3 text-sm font-bold">Ainda não há dados para exibir</p>
              <p className="mt-1 max-w-[260px] text-center text-xs leading-5 text-[#8a98ab]">
                Quando o primeiro evento for registrado, sua evolução aparecerá aqui.
              </p>
            </div>
          )}
        </section>

        <section className="analytics-card p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h2 className="text-base font-bold text-[#10233f]">Funil de conversão</h2>
              <p className="mt-1 text-xs text-[#8a98ab]">Progressão dos visitantes</p>
            </div>
            <Funnel className="text-[#1769e0]" />
          </div>
          <ol className="flex flex-col gap-3">
            {funnel.map((step, i) => (
              <li key={step.label}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-semibold text-[#53647c]">
                    {i + 1}. {step.label}
                  </span>
                  <span className="font-bold text-[#10233f]">{int.format(step.value)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#edf2f8]">
                  <div className="h-full rounded-full bg-[#1769e0]" style={{ width: `${(step.value / funnelMax) * 100}%` }} />
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {!isRedirect && (
        <section className="analytics-card mt-5 overflow-hidden">
          <CardHeader title="Performance por página" subtitle="Resultados das suas páginas de oferta" />
          <div className="overflow-x-auto">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Página</th>
                  <th>Visitas</th>
                  <th>Cliques</th>
                  <th>Taxa de clique</th>
                  <th>Vendas</th>
                  <th>Conversão</th>
                  <th>Faturamento</th>
                  <th>Por oferta</th>
                </tr>
              </thead>
              <tbody>
                {data?.pages
                  .filter((p) => !isPage || `page:${p.slug}` === target)
                  .map((p) => (
                    <tr key={p.slug}>
                      <td>
                        <div className="font-bold text-[#1769e0]">{p.name}</div>
                        <div className="font-mono text-[11px] text-[#8a98ab]">{p.path}</div>
                      </td>
                      <td className="tabular-nums">{int.format(p.views)}</td>
                      <td className="tabular-nums">{int.format(p.clicks)}</td>
                      <td className="tabular-nums">{pct(p.clicks, p.views)}</td>
                      <td className="font-bold tabular-nums text-[#10233f]">{int.format(p.sales)}</td>
                      <td className="tabular-nums">{pct(p.sales, p.views)}</td>
                      <td className="font-bold tabular-nums text-[#10233f]">{usd.format(p.revenueUsd)}</td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(p.offers).length === 0 && <span>—</span>}
                          {Object.entries(p.offers).map(([offer, n]) => (
                            <span key={offer} className="rounded-lg bg-[#eaf2ff] px-2 py-0.5 text-[11px] font-bold text-[#1769e0]">
                              {OFFER_LABELS[offer] ?? offer}: {n}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {!isPage && (
        <section className="analytics-card mt-5 overflow-hidden">
          <CardHeader title="Redirecionadores" subtitle="Acessos de quem é do Brasil e de fora" />
          <div className="overflow-x-auto">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Redirecionador</th>
                  <th>Acessos</th>
                  <th>Brasil</th>
                  <th>Fora</th>
                  <th>Principais países</th>
                </tr>
              </thead>
              <tbody>
                {data?.redirectors
                  .filter((r) => !isRedirect || `redirect:${r.slug}` === target)
                  .map((r) => (
                    <tr key={r.slug}>
                      <td>
                        <div className="font-bold text-[#1769e0]">{r.name}</div>
                        <div className="font-mono text-[11px] text-[#8a98ab]">{r.path}</div>
                      </td>
                      <td className="font-bold tabular-nums text-[#10233f]">{int.format(r.visits)}</td>
                      <td className="tabular-nums">{int.format(r.br)}</td>
                      <td className="tabular-nums">{int.format(r.intl)}</td>
                      <td>{r.topCountries.length === 0 ? "—" : r.topCountries.map((c) => `${countryName(c.country)} (${c.count})`).join(", ")}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <section className="analytics-card p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h2 className="text-base font-bold text-[#10233f]">Top países</h2>
              <p className="mt-1 text-xs text-[#8a98ab]">Visitantes por localização</p>
            </div>
            <MapPin className="text-[#1769e0]" />
          </div>
          {!data?.countries.length ? (
            <div className="analytics-empty-small">
              <GlobeHemisphereWest />
              <p>Nenhum país identificado</p>
              <span>Os dados aparecerão após os primeiros acessos.</span>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {data.countries.map((c) => {
                const max = data.countries[0]?.acessos || 1
                return (
                  <li key={c.country}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 font-semibold text-[#53647c]">
                        <span className="w-6 font-mono text-[11px] text-[#8a98ab]">{c.country}</span>
                        {countryName(c.country)}
                      </span>
                      <span className="tabular-nums text-[#71809a]">
                        <span className="font-bold text-[#10233f]">{int.format(c.acessos)}</span> acessos ·{" "}
                        <span className="font-bold text-[#24a166]">{int.format(c.vendas)}</span> vendas
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#edf2f8]">
                      <div className="h-full rounded-full bg-[#1769e0]" style={{ width: `${(c.acessos / max) * 100}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="analytics-card p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h2 className="text-base font-bold text-[#10233f]">Últimas vendas</h2>
              <p className="mt-1 text-xs text-[#8a98ab]">Pagamentos aprovados no período</p>
            </div>
            <Receipt className="text-[#1769e0]" />
          </div>
          {!data?.recentSales.length ? (
            <div className="analytics-empty-small">
              <Receipt />
              <p>Nenhuma venda no período</p>
              <span>As vendas aprovadas aparecerão aqui.</span>
            </div>
          ) : (
            <ul className="flex flex-col">
              {data.recentSales.map((s, i) => (
                <li key={`${s.t}-${i}`} className="flex items-center justify-between gap-3 border-t border-[#edf1f6] py-3 first:border-0 first:pt-0">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-[#10233f]">
                      {s.target} · {OFFER_LABELS[s.offer] ?? s.offer}
                    </span>
                    <span className="text-[11px] text-[#8a98ab]">
                      {new Date(s.t).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })} ·{" "}
                      {countryName(s.country)}
                    </span>
                  </div>
                  <span className="text-sm font-bold tabular-nums text-[#24a166]">{money(s.amount, s.currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  muted,
  bar,
}: {
  label: string
  value: string
  hint?: string
  icon: React.ElementType
  tone: Tone
  muted?: boolean
  bar: number
}) {
  return (
    <div className={`analytics-card analytics-card-hover p-4 sm:p-5 ${muted ? "opacity-45" : ""}`}>
      <div className={`analytics-metric-icon ${tone}`}>
        <Icon weight="fill" />
      </div>
      <p className="mt-4 text-[25px] font-bold tracking-tight tabular-nums text-[#10233f]">{value}</p>
      <p className="mt-1 text-xs font-medium text-[#7b8aa0]">{label}</p>
      <p className="mt-0.5 min-h-4 text-[11px] text-[#9aa7b8]">{hint}</p>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#edf2f8]">
        <div className="h-full rounded-full bg-[#1769e0]" style={{ width: `${Math.min(1, bar) * 100}%` }} />
      </div>
    </div>
  )
}

function CardHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="border-b border-[#edf1f6] px-5 py-5 sm:px-6">
      <h2 className="text-base font-bold text-[#10233f]">{title}</h2>
      <p className="mt-1 text-xs text-[#8a98ab]">{subtitle}</p>
    </div>
  )
}
