"use client"

import { useState } from "react"
import useSWR from "swr"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { OFFER_LABELS, type MetricsRange, type MetricsResponse, type PainelConfig } from "@/lib/painel/types"
import { countryName, fetcher, int, money, pct, usd } from "./format"

const RANGE_LABELS: Record<MetricsRange, string> = { today: "Hoje", "7d": "7 dias", "30d": "30 dias", all: "Tudo" }

const chartConfig = {
  acessos: { label: "Acessos", color: "var(--chart-2)" },
  vendas: { label: "Vendas", color: "var(--chart-1)" },
} satisfies ChartConfig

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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-balance">Métricas</h1>
          <p className="text-sm text-muted-foreground">Horário de Brasília. Atualiza a cada 30 segundos.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={target} onValueChange={setTarget}>
            <SelectTrigger className="w-56" aria-label="Filtrar por página ou redirecionador">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todo o site</SelectItem>
              <SelectGroup>
                <SelectLabel>Páginas de venda</SelectLabel>
                {config?.pages.map((p) => (
                  <SelectItem key={p.slug} value={`page:${p.slug}`}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel>Redirecionadores</SelectLabel>
                {config?.redirectors.map((r) => (
                  <SelectItem key={r.slug} value={`redirect:${r.slug}`}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <ToggleGroup
            type="single"
            variant="outline"
            value={range}
            onValueChange={(v) => v && setRange(v as MetricsRange)}
            aria-label="Período"
          >
            {(Object.keys(RANGE_LABELS) as MetricsRange[]).map((r) => (
              <ToggleGroupItem key={r} value={r} className="px-3">
                {RANGE_LABELS[r]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Button variant="outline" size="icon" onClick={() => mutate()} aria-label="Atualizar">
            <RefreshCw className={isValidating ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 p-4 text-sm text-destructive">
          {error.message}
        </p>
      )}

      <section aria-label="Resumo" className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3 lg:grid-cols-6">
        <Stat label="Acessos redirecionadores" value={t ? int.format(t.visits) : "—"} muted={isPage} />
        <Stat label="Visualizações de página" value={t ? int.format(t.views) : "—"} muted={isRedirect} />
        <Stat label="Cliques em comprar" value={t ? int.format(t.clicks) : "—"} hint={t ? `${pct(t.clicks, t.views)} das visitas` : undefined} muted={isRedirect} />
        <Stat label="Checkouts abertos" value={t ? int.format(t.checkouts) : "—"} muted={isRedirect} />
        <Stat label="Vendas" value={t ? int.format(t.sales) : "—"} hint={t ? `${pct(t.sales, t.views)} conversão` : undefined} highlight muted={isRedirect} />
        <Stat label="Faturamento (aprox.)" value={t ? usd.format(t.revenueUsd) : "—"} hint={t && t.sales ? `${usd.format(t.revenueUsd / t.sales)} por venda` : undefined} highlight muted={isRedirect} />
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-medium text-muted-foreground">Acessos e vendas — {RANGE_LABELS[range]}</h2>
        {isLoading && !data ? (
          <div className="h-64 animate-pulse rounded-lg bg-muted" />
        ) : (
          <ChartContainer config={chartConfig} className="h-64 w-full">
            <AreaChart data={data?.series ?? []} margin={{ left: -16, right: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={16} />
              <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area dataKey="acessos" type="monotone" stroke="var(--color-acessos)" fill="var(--color-acessos)" fillOpacity={0.15} />
              <Area dataKey="vendas" type="monotone" stroke="var(--color-vendas)" fill="var(--color-vendas)" fillOpacity={0.3} />
            </AreaChart>
          </ChartContainer>
        )}
      </section>

      {!isRedirect && (
        <Panel title="Páginas de venda">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-4 py-2 font-medium">Página</th>
                  <th className="px-4 py-2 text-right font-medium">Visitas</th>
                  <th className="px-4 py-2 text-right font-medium">Cliques</th>
                  <th className="px-4 py-2 text-right font-medium">Taxa de clique</th>
                  <th className="px-4 py-2 text-right font-medium">Vendas</th>
                  <th className="px-4 py-2 text-right font-medium">Conversão</th>
                  <th className="px-4 py-2 text-right font-medium">Faturamento</th>
                  <th className="px-4 py-2 font-medium">Por oferta</th>
                </tr>
              </thead>
              <tbody>
                {data?.pages
                  .filter((p) => !isPage || `page:${p.slug}` === target)
                  .map((p) => (
                    <tr key={p.slug} className="border-b border-border last:border-0">
                      <td className="px-4 py-3">
                        <div className="font-medium">{p.name}</div>
                        <div className="font-mono text-xs text-muted-foreground">{p.path}</div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{int.format(p.views)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{int.format(p.clicks)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{pct(p.clicks, p.views)}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-primary">{int.format(p.sales)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{pct(p.sales, p.views)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{usd.format(p.revenueUsd)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(p.offers).length === 0 && <span className="text-muted-foreground">—</span>}
                          {Object.entries(p.offers).map(([offer, n]) => (
                            <span key={offer} className="rounded bg-secondary px-1.5 py-0.5 text-xs">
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
        </Panel>
      )}

      {!isPage && (
        <Panel title="Redirecionadores">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-4 py-2 font-medium">Redirecionador</th>
                  <th className="px-4 py-2 text-right font-medium">Acessos</th>
                  <th className="px-4 py-2 text-right font-medium">Brasil</th>
                  <th className="px-4 py-2 text-right font-medium">Fora</th>
                  <th className="px-4 py-2 font-medium">Principais países</th>
                </tr>
              </thead>
              <tbody>
                {data?.redirectors
                  .filter((r) => !isRedirect || `redirect:${r.slug}` === target)
                  .map((r) => (
                    <tr key={r.slug} className="border-b border-border last:border-0">
                      <td className="px-4 py-3">
                        <div className="font-medium">{r.name}</div>
                        <div className="font-mono text-xs text-muted-foreground">{r.path}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{int.format(r.visits)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{int.format(r.br)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{int.format(r.intl)}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {r.topCountries.length === 0 ? "—" : r.topCountries.map((c) => `${countryName(c.country)} (${c.count})`).join(", ")}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Países">
          <ul className="flex flex-col">
            {data?.countries.length === 0 && <li className="px-4 py-6 text-sm text-muted-foreground">Sem dados no período.</li>}
            {data?.countries.map((c) => {
              const max = data.countries[0]?.acessos || 1
              return (
                <li key={c.country} className="flex flex-col gap-1.5 border-b border-border px-4 py-2.5 last:border-0">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2">
                      <span className="w-7 font-mono text-xs text-muted-foreground">{c.country}</span>
                      {countryName(c.country)}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {int.format(c.acessos)} acessos · <span className="text-primary">{int.format(c.vendas)} vendas</span>
                    </span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-chart-2" style={{ width: `${(c.acessos / max) * 100}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>

        <Panel title="Últimas vendas">
          <ul className="flex flex-col">
            {data?.recentSales.length === 0 && <li className="px-4 py-6 text-sm text-muted-foreground">Nenhuma venda no período.</li>}
            {data?.recentSales.map((s, i) => (
              <li key={`${s.t}-${i}`} className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 text-sm last:border-0">
                <div className="flex flex-col">
                  <span className="font-medium">
                    {s.target} · {OFFER_LABELS[s.offer] ?? s.offer}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(s.t).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })} ·{" "}
                    {countryName(s.country)}
                  </span>
                </div>
                <span className="font-semibold tabular-nums text-primary">{money(s.amount, s.currency)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

function Stat({ label, value, hint, highlight, muted }: { label: string; value: string; hint?: string; highlight?: boolean; muted?: boolean }) {
  return (
    <div className={`flex flex-col gap-1 bg-card p-4 ${muted ? "opacity-40" : ""}`}>
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-2xl font-semibold tabular-nums ${highlight ? "text-primary" : ""}`}>{value}</span>
      <span className="min-h-4 text-xs text-muted-foreground">{hint}</span>
    </div>
  )
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <h2 className="border-b border-border px-4 py-3 text-sm font-medium">{title}</h2>
      {children}
    </section>
  )
}
