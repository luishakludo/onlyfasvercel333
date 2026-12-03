"use client"

import { useMemo, useState } from "react"
import { BadgeDollarSign, Eye, MousePointerClick, RefreshCw, ShoppingCart, TrendingUp, Undo2, Users } from "lucide-react"
import { OFFER_LABELS, type MetricsRange, type MetricsResponse } from "@/lib/admin/types"
import { EmptyNote, ErrorNote, Segmented } from "./clay"
import { countryName, formatInt, formatPct, formatUsd } from "./format"
import { ActivityChart, Funnel, Kpi, Panel, RangeTabs, RecentSales } from "./metric-parts"
import { useAdminConfig, useMetrics } from "./use-admin-data"

type Tab = "pages" | "redirectors" | "back" | "countries" | "sales"

const TABS: { value: Tab; label: string }[] = [
  { value: "pages", label: "Páginas" },
  { value: "redirectors", label: "Redirecionadores" },
  { value: "back", label: "Back redirect" },
  { value: "countries", label: "Países" },
  { value: "sales", label: "Vendas" },
]

export function MetricsView() {
  const [range, setRange] = useState<MetricsRange>("7d")
  const [target, setTarget] = useState("all")
  const [tab, setTab] = useState<Tab>("pages")
  const { data, error, isValidating, mutate } = useMetrics(range, target)
  const { data: config } = useAdminConfig()
  const totals = data?.totals

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-display hidden text-3xl font-bold lg:block">Métricas</h2>
          <p className="text-sm text-ink/60 lg:mt-1">Veja o desempenho de cada página e de cada link, separado.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:w-64 sm:flex-none">
            <label htmlFor="metrics-target" className="text-sm font-semibold text-ink/75">
              Filtrar por
            </label>
            <select id="metrics-target" value={target} onChange={(event) => setTarget(event.target.value)} className="clay-input">
              <option value="all">Todo o site</option>
              {config?.pages.length ? (
                <optgroup label="Páginas de venda">
                  {config.pages.map((page) => (
                    <option key={page.slug} value={`page:${page.slug}`}>
                      {page.name}
                    </option>
                  ))}
                </optgroup>
              ) : null}
              {config?.redirectors.length ? (
                <optgroup label="Redirecionadores">
                  {config.redirectors.map((redirector) => (
                    <option key={redirector.slug} value={`redirect:${redirector.slug}`}>
                      {redirector.name}
                    </option>
                  ))}
                </optgroup>
              ) : null}
            </select>
          </div>
          <button type="button" onClick={() => mutate()} aria-label="Atualizar números" className="clay-btn-soft clay-btn-icon">
            <RefreshCw className={isValidating ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <RangeTabs value={range} onChange={setRange} />
        <p className="text-sm font-semibold text-ink/65">
          {data ? `${formatInt(data.totals.sales)} vendas · ${formatUsd(data.totals.revenueUsd)}` : "Carregando..."}
        </p>
      </div>

      {error ? <ErrorNote>{error.message}</ErrorNote> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Kpi
          hero
          accent="honey"
          icon={BadgeDollarSign}
          label="Faturamento"
          value={totals ? formatUsd(totals.revenueUsd) : null}
          sub="Convertido para dólar"
          className="col-span-2 lg:col-span-1"
        />
        <Kpi
          hero
          accent="honey"
          icon={ShoppingCart}
          label="Vendas"
          value={totals ? formatInt(totals.sales) : null}
          sub={totals ? `${formatInt(totals.checkouts)} checkouts iniciados` : undefined}
        />
        <Kpi
          hero
          accent="jade"
          icon={TrendingUp}
          label="Conversão"
          value={totals ? formatPct(totals.sales, totals.checkouts) : null}
          sub="Vendas sobre checkouts"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 [&>:last-child]:col-span-2 lg:[&>:last-child]:col-span-1">
        <Kpi icon={Users} label="Acessos nos links" value={totals ? formatInt(totals.visits) : null} sub="Pelos redirecionadores" />
        <Kpi icon={Eye} label="Visualizações" value={totals ? formatInt(totals.views) : null} sub="Páginas abertas" />
        <Kpi
          icon={MousePointerClick}
          label="Cliques em comprar"
          value={totals ? formatInt(totals.clicks) : null}
          sub={totals ? `${formatPct(totals.clicks, totals.views)} das visualizações` : undefined}
        />
        <Kpi
          icon={ShoppingCart}
          label="Checkouts iniciados"
          value={totals ? formatInt(totals.checkouts) : null}
          sub={totals ? `${formatPct(totals.checkouts, totals.clicks)} dos cliques` : undefined}
        />
        <Kpi icon={Undo2} label="Back redirect" value={totals ? formatInt(totals.backs) : null} sub="Voltaram e foram redirecionadas" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Movimento" description="Acessos e vendas ao longo do período escolhido.">
          <ActivityChart series={data?.series ?? []} />
        </Panel>
        <Panel title="Funil de conversão" description="Onde as pessoas desistem no caminho até a compra.">
          {totals ? <Funnel totals={totals} /> : <div className="clay-inset h-48 animate-pulse" />}
        </Panel>
      </div>

      <Segmented label="Detalhes" value={tab} options={TABS} onChange={setTab} />

      {!data ? (
        <div className="clay-inset h-40 animate-pulse" />
      ) : tab === "pages" ? (
        <PagesTab
          data={data}
          focusedSlug={target.startsWith("page:") ? target.slice(5) : null}
          onFocus={(slug) => {
            setTarget(slug ? `page:${slug}` : "all")
            window.scrollTo({ top: 0, behavior: "smooth" })
          }}
        />
      ) : tab === "redirectors" ? (
        <RedirectorsTab data={data} />
      ) : tab === "back" ? (
        <BackRedirectTab data={data} />
      ) : tab === "countries" ? (
        <CountriesTab data={data} />
      ) : (
        <Panel title="Últimas vendas" description="As 12 compras mais recentes do filtro atual.">
          <RecentSales sales={data.recentSales} />
        </Panel>
      )}
    </div>
  )
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="clay-inset flex min-w-0 flex-col gap-0.5 px-3 py-2.5">
      <span className="truncate text-sm text-ink/60">{label}</span>
      <span
        className={
          strong
            ? "font-display truncate text-lg font-bold text-jade tabular-nums"
            : "font-display truncate text-lg font-bold tabular-nums"
        }
      >
        {value}
      </span>
    </div>
  )
}

function PagesTab({
  data,
  focusedSlug,
  onFocus,
}: {
  data: MetricsResponse
  focusedSlug: string | null
  onFocus: (slug: string | null) => void
}) {
  if (data.pages.length === 0) return <EmptyNote>Nenhuma página cadastrada.</EmptyNote>
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {data.pages.map((page) => {
        const offers = Object.entries(page.offers).sort((a, b) => b[1] - a[1])
        const topOffer = Math.max(...offers.map(([, count]) => count), 1)
        return (
          <article key={page.slug} className="clay flex min-w-0 flex-col gap-4 p-4 sm:p-5">
            <header className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display truncate text-lg font-bold">{page.name}</h3>
                <p className="truncate text-sm text-ink/60">{page.path}</p>
              </div>
              <button
                type="button"
                onClick={() => onFocus(focusedSlug === page.slug ? null : page.slug)}
                aria-pressed={focusedSlug === page.slug}
                className="clay-btn-soft shrink-0 px-3 py-2 text-sm font-semibold"
              >
                {focusedSlug === page.slug ? "Ver tudo" : "Só esta"}
              </button>
            </header>
            <div className="grid grid-cols-[0.8fr_1fr_1.35fr] gap-2">
              <Stat label="Vendas" value={formatInt(page.sales)} strong />
              <Stat label="Conversão" value={formatPct(page.sales, page.checkouts)} strong />
              <Stat label="Faturamento" value={formatUsd(page.revenueUsd)} strong />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat label="Visualizações" value={formatInt(page.views)} />
              <Stat label="Cliques" value={formatInt(page.clicks)} />
              <Stat label="Taxa de clique" value={formatPct(page.clicks, page.views)} />
              <Stat label="Checkouts" value={formatInt(page.checkouts)} />
              <Stat label="Back redirect" value={formatInt(page.backs)} />
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold text-ink/70">Vendas por plano</p>
              {offers.length === 0 ? (
                <p className="text-sm text-ink/55">Sem vendas neste período.</p>
              ) : (
                offers.map(([offer, count]) => (
                  <div key={offer} className="flex flex-col gap-1">
                    <div className="flex justify-between text-sm">
                      <span>{OFFER_LABELS[offer] ?? offer}</span>
                      <span className="font-semibold tabular-nums">{formatInt(count)}</span>
                    </div>
                    <div className="clay-bar honey">
                      <span style={{ width: `${(count / topOffer) * 100}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}

function RedirectorsTab({ data }: { data: MetricsResponse }) {
  if (data.redirectors.length === 0) return <EmptyNote>Nenhum redirecionador cadastrado.</EmptyNote>
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {data.redirectors.map((redirector) => (
        <article key={redirector.slug} className="clay flex min-w-0 flex-col gap-4 p-4 sm:p-5">
          <header className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-display truncate text-lg font-bold">{redirector.name}</h3>
              <p className="truncate text-sm text-ink/60">{redirector.path}</p>
            </div>
            <p className="font-display shrink-0 text-2xl font-bold tabular-nums">{formatInt(redirector.visits)}</p>
          </header>
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-sm">
              <span>Brasil: {formatInt(redirector.br)}</span>
              <span>Fora do Brasil: {formatInt(redirector.intl)}</span>
            </div>
            <div className="clay-bar">
              <span style={{ width: `${redirector.visits ? (redirector.br / redirector.visits) * 100 : 0}%` }} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-semibold text-ink/70">Principais países</p>
            {redirector.topCountries.length === 0 ? (
              <p className="text-sm text-ink/55">Sem acessos neste período.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {redirector.topCountries.map((item) => (
                  <li key={item.country} className="clay-inset px-3 py-1.5 text-sm">
                    {countryName(item.country)} · <strong className="tabular-nums">{formatInt(item.count)}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </article>
      ))}
    </div>
  )
}

function BackRedirectTab({ data }: { data: MetricsResponse }) {
  const top = Math.max(...data.backRedirects.map((item) => item.count), 1)
  return (
    <Panel
      title="Back redirect"
      description="Quantas pessoas tentaram voltar e foram redirecionadas, por página de origem."
      action={<p className="font-display text-2xl font-bold tabular-nums">{formatInt(data.totals.backs)}</p>}
    >
      {data.backRedirects.length === 0 ? (
        <EmptyNote>Ninguém caiu no back redirect neste período.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-4">
          {data.backRedirects.map((item) => (
            <li key={item.target} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate font-semibold">/{item.target === "home" ? "" : item.target}</span>
                <strong className="shrink-0 tabular-nums">{formatInt(item.count)}</strong>
              </div>
              <div className="clay-bar">
                <span style={{ width: `${(item.count / top) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function CountriesTab({ data }: { data: MetricsResponse }) {
  const top = useMemo(() => Math.max(...data.countries.map((country) => country.acessos), 1), [data.countries])
  return (
    <Panel title="Países" description="De onde vêm os acessos e as vendas.">
      {data.countries.length === 0 ? (
        <EmptyNote>Sem dados de localização neste período.</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-4">
          {data.countries.map((country) => (
            <li key={country.country} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold">{countryName(country.country)}</span>
                <span className="tabular-nums text-ink/65">
                  {formatInt(country.acessos)} acessos · <strong className="text-ink">{formatInt(country.vendas)}</strong> vendas
                </span>
              </div>
              <div className="clay-bar">
                <span style={{ width: `${(country.acessos / top) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
