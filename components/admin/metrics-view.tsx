"use client"

import { useMemo, useState } from "react"
import { BadgeDollarSign, ChevronRight, Globe, RefreshCw, ShoppingCart, TrendingUp, Users } from "lucide-react"
import { resolveAssets } from "@/lib/admin/templates"
import type { MetricsRange, PageMetrics, RedirectorMetrics } from "@/lib/admin/types"
import { EmptyNote, ErrorNote } from "./clay"
import { Flag } from "./flag"
import { countryName, formatInt, formatPct, formatUsd } from "./format"
import { ActivityChart, Funnel, Kpi, Panel, RangeTabs, RankRow, RecentSales } from "./metric-parts"
import { PageDetail } from "./page-detail"
import { Overlay, Rail, Section } from "./rail"
import { useAdminConfig, useMetrics } from "./use-admin-data"

export function MetricsView() {
  const [range, setRange] = useState<MetricsRange>("7d")
  const [selected, setSelected] = useState<string | null>(null)
  const { data, error, isValidating, mutate } = useMetrics(range)
  const { data: scoped } = useMetrics(range, selected ? `page:${selected}` : "all")
  const { data: config } = useAdminConfig()
  const totals = data?.totals

  const covers = useMemo(
    () => new Map((config?.pages ?? []).map((page) => [page.slug, resolveAssets(page).coverImage])),
    [config],
  )
  const pages = useMemo(
    () => [...(data?.pages ?? [])].sort((a, b) => b.revenueUsd - a.revenueUsd || b.views - a.views),
    [data?.pages],
  )
  const selectedName = pages.find((page) => page.slug === selected)?.name ?? "Página"
  const topCountries = (data?.countries ?? []).slice(0, 6)
  const topCountry = Math.max(...topCountries.map((country) => country.acessos), 1)

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display hidden text-3xl font-bold lg:block">Métricas</h2>
          <p className="text-sm text-ink/60 text-pretty lg:mt-1">O que está acontecendo no seu site, do mais importante para o menos.</p>
        </div>
        <div className="flex items-center gap-2">
          <RangeTabs value={range} onChange={setRange} />
          <button type="button" onClick={() => mutate()} aria-label="Atualizar números" className="clay-btn-soft clay-btn-icon shrink-0">
            <RefreshCw className={isValidating ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
          </button>
        </div>
      </div>

      {error ? <ErrorNote>{error.message}</ErrorNote> : null}

      <Section title="Resumo">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi
            hero
            accent="honey"
            className="col-span-2 lg:col-span-1"
            icon={BadgeDollarSign}
            label="Faturamento"
            value={totals ? formatUsd(totals.revenueUsd) : null}
            sub="Em dólar"
          />
          <Kpi
            icon={ShoppingCart}
            label="Vendas"
            value={totals ? formatInt(totals.sales) : null}
            sub={totals ? `${formatInt(totals.checkouts)} checkouts` : undefined}
          />
          <Kpi
            icon={TrendingUp}
            label="Conversão"
            value={totals ? formatPct(totals.sales, totals.checkouts) : null}
            sub="Checkouts que viraram venda"
          />
          <Kpi
            icon={Users}
            label="Acessos"
            value={totals ? formatInt(totals.visits + totals.views) : null}
            sub="Em páginas e links"
            className="col-span-2 lg:col-span-1"
          />
        </div>
      </Section>

      <Section title="Suas páginas" description="Toque numa página para ver o que as pessoas fazem nela.">
        {!data ? (
          <div className="clay-inset h-48 animate-pulse" />
        ) : pages.length === 0 ? (
          <EmptyNote>Nenhuma página cadastrada.</EmptyNote>
        ) : (
          <Rail label="Páginas de venda">
            {pages.map((page, index) => (
              <PageTile key={page.slug} page={page} rank={index + 1} cover={covers.get(page.slug)} onOpen={() => setSelected(page.slug)} />
            ))}
          </Rail>
        )}
      </Section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Movimento" description="Acessos e vendas dia a dia.">
          <ActivityChart series={data?.series ?? []} />
        </Panel>
        <Panel title="Funil" description="Onde as pessoas desistem até comprar.">
          {totals ? (
            <>
              <Funnel totals={totals} />
              {totals.backs > 0 ? (
                <p className="clay-inset px-3.5 py-3 text-sm text-ink/70 text-pretty">
                  <strong className="tabular-nums">{formatInt(totals.backs)}</strong> pessoas tentaram voltar e foram redirecionadas.
                </p>
              ) : null}
            </>
          ) : (
            <div className="clay-inset h-48 animate-pulse" />
          )}
        </Panel>
      </div>

      <Section title="Seus links" description="Quantas pessoas entraram por cada link e de onde.">
        {!data ? (
          <div className="clay-inset h-32 animate-pulse" />
        ) : data.redirectors.length === 0 ? (
          <EmptyNote>Nenhum link cadastrado.</EmptyNote>
        ) : (
          <Rail label="Links">
            {[...data.redirectors].sort((a, b) => b.visits - a.visits).map((item) => (
              <LinkTile key={item.slug} item={item} />
            ))}
          </Rail>
        )}
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="De onde vêm" description="Os países que mais acessam.">
          {topCountries.length === 0 ? (
            <EmptyNote>Sem dados de localização neste período.</EmptyNote>
          ) : (
            <ul className="flex flex-col gap-3.5">
              {topCountries.map((country) => (
                <RankRow
                  key={country.country}
                  lead={<Flag code={country.country} />}
                  title={countryName(country.country)}
                  sub={`${formatInt(country.vendas)} ${country.vendas === 1 ? "venda" : "vendas"}`}
                  value={`${formatInt(country.acessos)} acessos`}
                  share={(country.acessos / topCountry) * 100}
                  tone="jade"
                />
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Últimas vendas" description="As compras mais recentes.">
          <RecentSales sales={data?.recentSales ?? []} />
        </Panel>
      </div>

      <Overlay open={selected !== null} title={selectedName} subtitle="Detalhes da página" onClose={() => setSelected(null)}>
        {scoped?.detail && scoped.detail.slug === selected ? (
          <PageDetail detail={scoped.detail} />
        ) : (
          <div className="clay-inset h-64 animate-pulse" />
        )}
      </Overlay>
    </div>
  )
}

function PageTile({ page, rank, cover, onOpen }: { page: PageMetrics; rank: number; cover?: string; onOpen: () => void }) {
  const idle = page.views === 0 && page.sales === 0
  return (
    <button
      type="button"
      onClick={onOpen}
      className="clay admin-rise flex w-60 flex-col overflow-hidden text-left transition-transform active:scale-[0.98]"
    >
      <span className="relative block aspect-[16/10] w-full overflow-hidden bg-ink/10">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover || "/placeholder.svg"} alt="" loading="lazy" className={idle ? "size-full object-cover opacity-60 grayscale" : "size-full object-cover"} />
        ) : null}
        <span className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" aria-hidden="true" />
        <span className="absolute top-2 left-2 grid size-7 place-items-center rounded-lg bg-sand/90 text-sm font-bold text-ink tabular-nums">
          {rank}
        </span>
        <span className="absolute inset-x-3 bottom-2 flex min-w-0 flex-col">
          <span className="font-display truncate text-lg leading-tight font-bold text-sand">{page.name}</span>
          <span className="truncate text-sm text-sand/80">{page.path}</span>
        </span>
      </span>
      <span className="flex flex-col gap-1 p-3.5">
        <span className="font-display text-2xl leading-none font-bold tabular-nums text-jade">{formatUsd(page.revenueUsd)}</span>
        <span className="text-sm text-ink/65">
          {idle ? "Sem acessos neste período" : `${formatInt(page.sales)} vendas · ${formatPct(page.sales, page.checkouts)} conversão`}
        </span>
        <span className="mt-1 flex items-center gap-1 text-sm font-semibold text-ink/70">
          Ver detalhes
          <ChevronRight className="size-4" aria-hidden="true" />
        </span>
      </span>
    </button>
  )
}

function LinkTile({ item }: { item: RedirectorMetrics }) {
  const brShare = item.visits ? (item.br / item.visits) * 100 : 0
  return (
    <article className="clay admin-rise flex w-64 flex-col gap-3 p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display truncate text-lg leading-tight font-bold">{item.name}</h3>
          <p className="truncate text-sm text-ink/55">{item.path}</p>
        </div>
        <p className="font-display shrink-0 text-2xl leading-tight font-bold tabular-nums">{formatInt(item.visits)}</p>
      </header>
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
          {item.topCountries.slice(0, 3).map((entry) => (
            <li key={entry.country} className="clay-inset flex items-center gap-1.5 py-1 pr-2.5 pl-2 text-sm">
              <Flag code={entry.country} className="h-3.5 w-5" />
              <strong className="tabular-nums">{formatInt(entry.count)}</strong>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
