"use client"

import { useMemo, useState } from "react"
import {
  BadgeDollarSign,
  ChevronRight,
  Globe,
  Link2,
  MousePointerClick,
  RefreshCw,
  ShoppingCart,
  Users,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { resolveAssets } from "@/lib/admin/templates"
import type { MetricsResponse, OriginMetrics, PageMetrics, Period, RedirectorMetrics } from "@/lib/admin/types"
import { EmptyNote, ErrorNote } from "./clay"
import { Flag } from "./flag"
import { countryName, formatInt, formatMoney, formatPct, formatUsd } from "./format"
import { ActivityChart, Funnel, HoursChart, Panel, PeriodPicker, RankRow, RecentSales, SaleList, SummaryCard } from "./metric-parts"
import { PageDetail } from "./page-detail"
import { Overlay } from "./rail"
import { useAdminConfig, useMetrics } from "./use-admin-data"

type Topic = "vendas" | "acessos" | "site" | "paginas" | "links"

const TOPIC_TITLES: Record<Topic, { title: string; subtitle: string }> = {
  vendas: { title: "Vendas", subtitle: "Quanto entrou, de onde e a que horas" },
  acessos: { title: "Acessos", subtitle: "Quem entrou, de qual país e quando" },
  site: { title: "Comportamento no site", subtitle: "O que as pessoas fazem até pagar" },
  paginas: { title: "Páginas de venda", subtitle: "Toque numa página para ver os detalhes" },
  links: { title: "Links de entrada", subtitle: "Quantas pessoas entram por cada link" },
}

const REASON_LABELS: Record<string, string> = {
  card_declined: "Cartão recusado",
  generic_decline: "Recusado pelo banco",
  insufficient_funds: "Saldo insuficiente",
  expired_card: "Cartão vencido",
  incorrect_cvc: "CVC incorreto",
  incorrect_number: "Número do cartão incorreto",
  processing_error: "Erro de processamento",
  authentication_required: "Autenticação necessária",
  card_error: "Erro no cartão",
  lost_card: "Cartão perdido",
  stolen_card: "Cartão bloqueado",
  fraudulent: "Suspeita de fraude",
  validation_error: "Dados inválidos",
  api_connection_error: "Falha de conexão",
  unknown: "Motivo não informado",
}
const reasonLabel = (reason: string) => REASON_LABELS[reason] ?? reason.replace(/_/g, " ")

const plural = (count: number, one: string, many: string) => `${formatInt(count)} ${count === 1 ? one : many}`

export function MetricsView() {
  const [period, setPeriod] = useState<Period>({ range: "7d" })
  const [topic, setTopic] = useState<Topic | null>(null)
  const [selectedPage, setSelectedPage] = useState<string | null>(null)
  const { data, error, isValidating, mutate } = useMetrics(period)
  const { data: scoped } = useMetrics(period, selectedPage ? `page:${selectedPage}` : "all")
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
  const selectedName = pages.find((page) => page.slug === selectedPage)?.name ?? "Página"
  const totalSales = totals ? totals.sales + totals.sharkSales : 0

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display hidden text-3xl font-bold lg:block">Métricas</h2>
            <p className="text-sm text-ink/60 text-pretty lg:mt-1">Escolha o período e abra o assunto que quer ver.</p>
          </div>
          <button type="button" onClick={() => mutate()} aria-label="Atualizar números" className="clay-btn-soft clay-btn-icon shrink-0">
            <RefreshCw className={isValidating ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
          </button>
        </div>
        <PeriodPicker value={period} onChange={setPeriod} />
      </div>

      {error ? <ErrorNote>{error.message}</ErrorNote> : null}

      <SummaryCard
        statsClassName="grid-cols-3"
        lead={[
          {
            icon: BadgeDollarSign,
            tone: "honey",
            label: "Faturamento total",
            value: totals ? formatUsd(totals.totalRevenueUsd) : null,
            sub: totals ? `${plural(totalSales, "venda", "vendas")} · tudo em dólar` : undefined,
          },
        ]}
        stats={[
          { icon: Users, label: "Acessos", value: totals ? formatInt(totals.visits + totals.views) : null },
          {
            icon: ShoppingCart,
            label: "Conversão",
            value: totals ? formatPct(totals.sales, totals.checkouts) : null,
          },
          {
            icon: MousePointerClick,
            label: "Pagamentos com falha",
            value: totals ? formatInt(totals.paymentFailures) : null,
          },
        ]}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <TopicCard
          icon={BadgeDollarSign}
          title="Vendas"
          value={totals ? formatUsd(totals.totalRevenueUsd) : null}
          sub={totals ? `${plural(totalSales, "venda", "vendas")} · de onde vêm e horários` : undefined}
          onOpen={() => setTopic("vendas")}
        />
        <TopicCard
          icon={Users}
          title="Acessos"
          value={totals ? formatInt(totals.visits + totals.views) : null}
          sub={data ? `${plural(data.countries.length, "país", "países")} · por dia e horário` : undefined}
          onOpen={() => setTopic("acessos")}
        />
        <TopicCard
          icon={MousePointerClick}
          title="Comportamento no site"
          value={data ? plural(data.site.visitors, "pessoa", "pessoas") : null}
          sub={data ? `${formatInt(data.site.clickers)} clicaram · ${formatInt(data.site.checkoutPeople)} abriram o checkout` : undefined}
          onOpen={() => setTopic("site")}
        />
        <TopicCard
          icon={ShoppingCart}
          title="Páginas de venda"
          value={data ? formatInt(pages.length) : null}
          sub={pages[0] && pages[0].revenueUsd > 0 ? `Mais vende: ${pages[0].name}` : "Veja uma por uma"}
          onOpen={() => setTopic("paginas")}
        />
        <TopicCard
          icon={Link2}
          title="Links de entrada"
          value={totals ? formatInt(totals.visits) : null}
          sub={data ? `${plural(data.redirectors.length, "link", "links")} cadastrados` : undefined}
          onOpen={() => setTopic("links")}
          className="sm:col-span-2"
        />
      </div>

      <Overlay
        open={topic !== null}
        title={topic ? TOPIC_TITLES[topic].title : ""}
        subtitle={topic ? TOPIC_TITLES[topic].subtitle : undefined}
        onClose={() => setTopic(null)}
      >
        <PeriodPicker value={period} onChange={setPeriod} />
        {!data ? (
          <div className="clay-inset h-64 animate-pulse" />
        ) : (
          <>
            {topic === "vendas" ? <SalesTopic data={data} /> : null}
            {topic === "acessos" ? <VisitsTopic data={data} /> : null}
            {topic === "site" ? <SiteTopic data={data} /> : null}
            {topic === "paginas" ? <PagesTopic pages={pages} covers={covers} onOpen={setSelectedPage} /> : null}
            {topic === "links" ? <LinksTopic items={data.redirectors} origins={data.origins} /> : null}
          </>
        )}
      </Overlay>

      <Overlay open={selectedPage !== null} title={selectedName} subtitle="Detalhes da página" onClose={() => setSelectedPage(null)}>
        {scoped?.detail && scoped.detail.slug === selectedPage ? (
          <PageDetail detail={scoped.detail} />
        ) : (
          <div className="clay-inset h-64 animate-pulse" />
        )}
      </Overlay>
    </div>
  )
}

function TopicCard({
  icon: Icon,
  title,
  value,
  sub,
  onOpen,
  className,
}: {
  icon: LucideIcon
  title: string
  value: string | null
  sub?: string
  onOpen: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn("clay admin-rise flex min-w-0 flex-col gap-3 p-4 text-left transition-transform active:scale-[0.98]", className)}
    >
      <span className="flex items-center gap-3">
        <span className="clay-chip clay-chip-jade shrink-0">
          <Icon className="size-[18px] text-jade" aria-hidden="true" />
        </span>
        <span className="font-display min-w-0 flex-1 truncate text-lg font-bold">{title}</span>
        <ChevronRight className="size-5 shrink-0 text-ink/45" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        {value === null ? (
          <span className="clay-inset block h-8 w-28 animate-pulse" aria-hidden="true" />
        ) : (
          <span className="font-display truncate text-2xl leading-none font-bold tabular-nums">{value}</span>
        )}
        <span className="truncate text-sm text-ink/60">{sub ?? ""}</span>
      </span>
    </button>
  )
}

function SalesTopic({ data }: { data: MetricsResponse }) {
  const { totals } = data
  const totalSales = totals.sales + totals.sharkSales
  const average = totalSales > 0 ? totals.totalRevenueUsd / totalSales : 0
  const countries = data.countries.filter((country) => country.faturamento > 0).sort((a, b) => b.faturamento - a.faturamento).slice(0, 6)
  const top = Math.max(...countries.map((country) => country.faturamento), 1)
  const sharkSales = data.recentShark.map((sale, index) => ({
    key: `${sale.t}-${index}`,
    title: sale.plan || "Shark",
    date: new Date(sale.t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }),
    country: "BR",
    amount: formatMoney(sale.amount, sale.currency),
  }))

  return (
    <>
      <SummaryCard
        statsClassName="grid-cols-2"
        lead={[
          {
            icon: BadgeDollarSign,
            tone: "honey",
            label: "Total em dólar",
            value: formatUsd(totals.totalRevenueUsd),
            sub: `${plural(totalSales, "venda", "vendas")} · ticket médio ${formatUsd(average)}`,
          },
        ]}
        stats={[
          { icon: BadgeDollarSign, label: "Stripe (dólar)", value: formatUsd(totals.revenueUsd), sub: plural(totals.sales, "venda", "vendas") },
          {
            icon: BadgeDollarSign,
            label: "Shark (real)",
            value: formatMoney(totals.sharkRevenueBrl, "BRL"),
            sub: `≈ ${formatUsd(totals.sharkRevenueUsd)} · ${plural(totals.sharkSales, "venda", "vendas")}`,
          },
        ]}
      />
      <Panel title="Faturamento por dia" description="Stripe e Shark somados em dólar.">
        <RevenueByDay series={data.series} hourly={data.hourly} />
      </Panel>
      <Panel title="Horários das vendas" description="Em que hora do dia mais se vende (horário de Brasília).">
        <HoursChart data={data.hours} dataKey="vendas" name="Vendas" color="#d9992e" />
      </Panel>
      <Panel title="De onde vêm as vendas" description="Países que mais faturam na Stripe.">
        {countries.length === 0 ? (
          <EmptyNote>Nenhuma venda por país neste período.</EmptyNote>
        ) : (
          <ul className="flex flex-col gap-3.5">
            {countries.map((country) => (
              <RankRow
                key={country.country}
                lead={<Flag code={country.country} />}
                title={countryName(country.country)}
                sub={plural(country.vendas, "venda", "vendas")}
                value={formatUsd(country.faturamento)}
                share={(country.faturamento / top) * 100}
              />
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Últimas vendas Stripe">
        <RecentSales sales={data.recentSales} inUsd />
      </Panel>
      <Panel title="Últimas vendas Shark">
        <SaleList sales={sharkSales} emptyText="Nenhuma venda da Shark neste período." initial={5} />
      </Panel>
    </>
  )
}

function RevenueByDay({ series, hourly }: { series: MetricsResponse["series"]; hourly: boolean }) {
  const points = series.map((point) => ({ ...point, acessos: 0, vendas: point.total }))
  if (!points.some((point) => point.vendas > 0)) return <EmptyNote>Ainda não há faturamento neste período.</EmptyNote>
  return (
    <div className="flex flex-col gap-3">
      <ActivityChart series={points} variant="revenue" hourly={hourly} />
    </div>
  )
}

function VisitsTopic({ data }: { data: MetricsResponse }) {
  const [country, setCountry] = useState("all")
  const countries = data.countries.slice(0, 12)
  const top = Math.max(...countries.map((item) => item.acessos), 1)
  const series = country === "all" ? data.series : (data.countrySeries[country] ?? []).map((point) => ({ ...point, faturamento: 0, shark: 0, total: 0 }))

  return (
    <>
      <Panel title="Quem entrou" description="Acessos e vendas ao longo do período.">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="País">
          <CountryChip active={country === "all"} onClick={() => setCountry("all")}>
            Todos
          </CountryChip>
          {countries.slice(0, 5).map((item) => (
            <CountryChip key={item.country} active={country === item.country} onClick={() => setCountry(item.country)}>
              <Flag code={item.country} className="h-3.5 w-5" />
              {item.country}
            </CountryChip>
          ))}
        </div>
        <ActivityChart series={series} hourly={data.hourly && country === "all"} />
      </Panel>
      <Panel title="Horários de pico" description="Em que hora as pessoas mais entram.">
        <HoursChart data={data.hours} dataKey="acessos" name="Acessos" color="#2f7d69" />
      </Panel>
      <Panel title="Países" description="De onde vem cada acesso.">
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
                share={(item.acessos / top) * 100}
                tone="jade"
              />
            ))}
          </ul>
        )}
      </Panel>
    </>
  )
}

function CountryChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold",
        active ? "bg-jade text-sand" : "clay-inset text-ink/70",
      )}
    >
      {children}
    </button>
  )
}

function SiteTopic({ data }: { data: MetricsResponse }) {
  const { site, totals } = data
  const reasonsTop = Math.max(...site.failures.reasons.map((item) => item.count), 1)

  return (
    <>
      <SummaryCard
        statsClassName="grid-cols-2"
        lead={[
          { icon: Users, tone: "jade", label: "Pessoas no site", value: formatInt(site.visitors), sub: "Abriram alguma página de venda" },
        ]}
        stats={[
          { icon: Users, label: "Voltaram outro dia", value: formatInt(site.returning) },
          { icon: MousePointerClick, label: "Saíram sem clicar", value: formatInt(site.withoutClick) },
          { icon: MousePointerClick, label: "Clicaram em comprar", value: formatInt(site.clickers) },
          { icon: ShoppingCart, label: "Abriram o checkout", value: formatInt(site.checkoutPeople) },
        ]}
      />
      <Panel title="Do acesso à compra" description="Onde as pessoas desistem.">
        <Funnel totals={totals} />
        {totals.backs > 0 ? (
          <p className="clay-inset px-3.5 py-3 text-sm text-ink/70 text-pretty">
            <strong className="tabular-nums">{formatInt(totals.backs)}</strong> pessoas tentaram voltar e foram redirecionadas.
          </p>
        ) : null}
      </Panel>
      <Panel title="Ofertas" description="Cliques, desistências e vendas de cada plano.">
        {site.offers.length === 0 ? (
          <EmptyNote>Nenhuma oferta com atividade neste período.</EmptyNote>
        ) : (
          <ul className="flex flex-col divide-y divide-ink/10">
            {site.offers.map((offer) => (
              <li key={offer.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                <p className="font-semibold">{offer.label}</p>
                <dl className="grid grid-cols-4 gap-2 text-sm">
                  <Mini label="Cliques" value={offer.clicks} />
                  <Mini label="Fecharam" value={offer.closes} />
                  <Mini label="Checkout" value={offer.checkouts} />
                  <Mini label="Vendas" value={offer.sales} highlight />
                </dl>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Pagamentos que falharam" description="Quem tentou pagar e não conseguiu.">
        {site.failures.total === 0 ? (
          <EmptyNote>Nenhuma falha de pagamento neste período.</EmptyNote>
        ) : (
          <>
            <dl className="grid grid-cols-3 gap-2 text-sm">
              <Mini label="Falhas" value={site.failures.total} />
              <Mini label="Pessoas" value={site.failures.people} />
              <Mini label="Tentaram de novo" value={site.failures.retried} />
            </dl>
            <ul className="flex flex-col gap-3.5">
              {site.failures.reasons.map((item) => (
                <RankRow
                  key={item.reason}
                  title={reasonLabel(item.reason)}
                  value={formatInt(item.count)}
                  share={(item.count / reasonsTop) * 100}
                />
              ))}
            </ul>
          </>
        )}
      </Panel>
    </>
  )
}

function Mini({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="clay-inset flex min-w-0 flex-col gap-0.5 px-2.5 py-2">
      <dt className="truncate text-sm text-ink/60">{label}</dt>
      <dd className={cn("font-display text-lg leading-tight font-bold tabular-nums", highlight && "text-jade")}>{formatInt(value)}</dd>
    </div>
  )
}

function PagesTopic({ pages, covers, onOpen }: { pages: PageMetrics[]; covers: Map<string, string>; onOpen: (slug: string) => void }) {
  if (pages.length === 0) return <EmptyNote>Nenhuma página cadastrada.</EmptyNote>
  return (
    <ul className="grid grid-cols-2 gap-3">
      {pages.map((page, index) => (
        <li key={page.slug} className="min-w-0">
          <PageTile page={page} rank={index + 1} cover={covers.get(page.slug)} onOpen={() => onOpen(page.slug)} />
        </li>
      ))}
    </ul>
  )
}

function LinksTopic({ items, origins }: { items: RedirectorMetrics[]; origins: OriginMetrics[] }) {
  if (items.length === 0) return <EmptyNote>Nenhum link cadastrado.</EmptyNote>
  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3" aria-label="De onde vieram as vendas">
        <h3 className="font-display text-lg font-bold">De onde vieram as vendas</h3>
        {origins.length === 0 ? (
          <EmptyNote>Ainda sem acessos vindos dos links neste período.</EmptyNote>
        ) : (
          <ul className="flex flex-col gap-3">
            {origins.map((origin) => (
              <li key={origin.ref} className="clay admin-rise flex flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display truncate text-lg leading-tight font-bold">{origin.name}</p>
                    <p className="text-sm text-ink/60">
                      {formatInt(origin.views)} acessos · {formatInt(origin.checkouts)} checkouts · {formatInt(origin.sales)} vendas
                    </p>
                  </div>
                  <p className="font-display shrink-0 text-xl leading-tight font-bold tabular-nums text-jade">
                    {formatUsd(origin.revenueUsd)}
                  </p>
                </div>
                <ul className="flex flex-col divide-y divide-ink/10">
                  {origin.pages.map((page) => (
                    <li key={page.slug} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                      <span className="min-w-0 truncate text-ink/75">
                        {page.name} · {formatInt(page.views)} acessos
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">
                        {formatInt(page.sales)} vendas · {formatUsd(page.revenueUsd)}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
      <ul className="flex flex-col gap-3">
        {[...items].sort((a, b) => b.visits - a.visits).map((item) => (
          <li key={item.slug}>
            <LinkTile item={item} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function PageTile({ page, rank, cover, onOpen }: { page: PageMetrics; rank: number; cover?: string; onOpen: () => void }) {
  const idle = page.views === 0 && page.sales === 0
  return (
    <button
      type="button"
      onClick={onOpen}
      className="clay admin-rise flex w-full flex-col overflow-hidden text-left transition-transform active:scale-[0.98]"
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
          <span className="font-display truncate text-base leading-tight font-bold text-sand">{page.name}</span>
          <span className="truncate text-sm text-sand/80">{page.path}</span>
        </span>
      </span>
      <span className="flex flex-col gap-0.5 p-3">
        <span className="font-display text-xl leading-none font-bold tabular-nums text-jade">{formatUsd(page.revenueUsd)}</span>
        <span className="truncate text-sm text-ink/65">
          {idle ? "Sem acessos" : `${formatInt(page.sales)} vendas · ${formatPct(page.sales, page.checkouts)}`}
        </span>
      </span>
    </button>
  )
}

function LinkTile({ item }: { item: RedirectorMetrics }) {
  const brShare = item.visits ? (item.br / item.visits) * 100 : 0
  return (
    <article className="clay admin-rise flex flex-col gap-3 p-4">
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
      <p className="flex items-center justify-between gap-3 text-sm text-ink/70">
        <span>{formatInt(item.sales)} vendas</span>
        <strong className="font-bold tabular-nums text-jade">{formatUsd(item.revenueUsd)}</strong>
      </p>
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
