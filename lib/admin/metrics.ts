import { currencyConfig, type DisplayCurrency } from "@/lib/priv-localization"
import type { MetricsRange, MetricsResponse, AdminConfig, AdminEvent, Count, PageDetail } from "./types"
import { pagePath, redirectorPath } from "./types"

// Brazil (America/Sao_Paulo) has no DST, so a fixed -03:00 offset is accurate.
const BR_OFFSET_MS = 3 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

function brDateKey(iso: string) {
  return new Date(new Date(iso).getTime() - BR_OFFSET_MS).toISOString().slice(0, 10)
}

function brHour(iso: string) {
  return new Date(new Date(iso).getTime() - BR_OFFSET_MS).getUTCHours()
}

export function rangeStart(range: MetricsRange): string | undefined {
  if (range === "all") return undefined
  const nowBr = new Date(Date.now() - BR_OFFSET_MS)
  const todayStartUtc = Date.UTC(nowBr.getUTCFullYear(), nowBr.getUTCMonth(), nowBr.getUTCDate()) + BR_OFFSET_MS
  const days = range === "today" ? 0 : range === "7d" ? 6 : 29
  return new Date(todayStartUtc - days * DAY_MS).toISOString()
}

export function toUsd(amount = 0, currency = "USD") {
  const rate = currencyConfig[currency.toUpperCase() as DisplayCurrency]?.rate ?? 1
  return amount / rate
}

function toBrl(amount = 0, currency = "BRL") {
  const cur = currency.toUpperCase()
  if (cur === "BRL") return amount
  return toUsd(amount, cur) * currencyConfig.BRL.rate
}

const emptyBucket = () => ({ acessos: 0, vendas: 0, faturamento: 0, shark: 0 })

type Tally = { total: number; vids: Set<string> }
const tally = (): Tally => ({ total: 0, vids: new Set() })
const bump = (t: Tally, e: AdminEvent) => {
  t.total++
  if (e.vid) t.vids.add(e.vid)
}
const toCount = (t: Tally): Count => ({ total: t.total, unique: t.vids.size })

const PLAN_LABELS: [string, string][] = [
  ["priv-vip", "Plano VIP"],
  ["priv-basic", "Plano Básico"],
  ["priv-exclusive", "Plano Exclusivo"],
]

const DOWNSELL_LABELS: [string, string][] = [
  ["priv-vip-discount", "Downsell VIP"],
  ["priv-basic-discount", "Downsell Básico"],
  ["priv-exclusive-discount", "Downsell Exclusivo"],
  ["priv-exit-vip", "Back redirect (saída)"],
]

function buildPageDetail(events: AdminEvent[], page: { slug: string; name: string }): PageDetail {
  const views = tally()
  const clicks = tally()
  const checkouts = tally()
  const backs = tally()
  let sales = 0

  const offerTallies = () => ({ clicks: tally(), closes: tally(), checkouts: tally(), shown: tally(), closed: tally(), sales: 0 })
  const byOffer = new Map<string, ReturnType<typeof offerTallies>>()
  const offer = (id: string) => {
    const found = byOffer.get(id) ?? offerTallies()
    byOffer.set(id, found)
    return found
  }

  const byCountry = new Map<string, { views: Tally; clicks: Tally; checkouts: Tally; sales: number; backs: number }>()
  const country = (code: string) => {
    const found = byCountry.get(code) ?? { views: tally(), clicks: tally(), checkouts: tally(), sales: 0, backs: 0 }
    byCountry.set(code, found)
    return found
  }

  for (const e of events) {
    if (e.kind !== "page" || e.target !== page.slug || (e.type === "sale" && e.source === "shark")) continue
    const c = country(e.country || "??")
    const o = e.offer ? offer(e.offer) : null

    switch (e.type) {
      case "view":
        bump(views, e)
        bump(c.views, e)
        break
      case "click":
        bump(clicks, e)
        bump(c.clicks, e)
        if (o) bump(o.clicks, e)
        break
      case "popup_close":
        if (o) bump(o.closes, e)
        break
      case "checkout":
        bump(checkouts, e)
        bump(c.checkouts, e)
        if (o) bump(o.checkouts, e)
        break
      case "downsell_view":
        if (o) bump(o.shown, e)
        break
      case "downsell_close":
        if (o) bump(o.closed, e)
        break
      case "back":
        bump(backs, e)
        c.backs++
        break
      case "sale":
        sales++
        c.sales++
        if (o) o.sales++
        break
    }
  }

  const finish = (id: string) => {
    const o = offer(id)
    return { o, abandoned: Math.max(o.checkouts.total - o.sales, 0) }
  }

  return {
    slug: page.slug,
    name: page.name,
    views: toCount(views),
    clicks: toCount(clicks),
    checkouts: toCount(checkouts),
    sales,
    backs: toCount(backs),
    plans: PLAN_LABELS.map(([id, label]) => {
      const { o, abandoned } = finish(id)
      return { id, label, clicks: toCount(o.clicks), closes: toCount(o.closes), checkouts: toCount(o.checkouts), sales: o.sales, abandoned }
    }),
    downsells: DOWNSELL_LABELS.map(([id, label]) => {
      const { o, abandoned } = finish(id)
      return { id, label, shown: toCount(o.shown), closed: toCount(o.closed), checkouts: toCount(o.checkouts), sales: o.sales, abandoned }
    }),
    countries: [...byCountry.entries()]
      .map(([code, v]) => ({
        country: code,
        views: toCount(v.views),
        clicks: toCount(v.clicks),
        checkouts: toCount(v.checkouts),
        sales: v.sales,
        backs: v.backs,
      }))
      .sort((a, b) => b.views.total - a.views.total || b.sales - a.sales)
      .slice(0, 30),
  }
}

export function aggregate(events: AdminEvent[], config: AdminConfig, range: MetricsRange, target: string): MetricsResponse {
  const filtered = target === "all" ? events : events.filter((e) => `${e.kind}:${e.target}` === target)

  const totals = { visits: 0, views: 0, clicks: 0, checkouts: 0, backs: 0, sales: 0, revenueUsd: 0, sharkSales: 0, sharkRevenueBrl: 0 }
  const backMap = new Map<string, number>()
  const recentShark: MetricsResponse["recentShark"] = []
  const pageMap = new Map(
    config.pages.map((p) => [
      p.slug,
      { slug: p.slug, name: p.name, path: pagePath(p), views: 0, clicks: 0, checkouts: 0, sales: 0, revenueUsd: 0, backs: 0, offers: {} as Record<string, number> },
    ]),
  )
  const redirMap = new Map(
    config.redirectors.map((r) => [
      r.slug,
      { slug: r.slug, name: r.name, path: redirectorPath(r), visits: 0, br: 0, intl: 0, countries: new Map<string, number>() },
    ]),
  )
  const countries = new Map<string, { acessos: number; vendas: number; faturamento: number }>()
  const series = new Map<string, ReturnType<typeof emptyBucket>>()

  if (range === "today") {
    for (let h = 0; h < 24; h++) series.set(`${String(h).padStart(2, "0")}h`, emptyBucket())
  } else if (range !== "all") {
    const start = new Date(rangeStart(range)!).getTime()
    const days = range === "7d" ? 7 : 30
    for (let d = 0; d < days; d++) series.set(brDateKey(new Date(start + d * DAY_MS).toISOString()), emptyBucket())
  }

  const recentSales: MetricsResponse["recentSales"] = []

  for (const e of filtered) {
    const bucketKey = range === "today" ? `${String(brHour(e.t)).padStart(2, "0")}h` : brDateKey(e.t)
    const bucket = series.get(bucketKey) ?? emptyBucket()
    series.set(bucketKey, bucket)

    // Shark sales are in reais and live apart from the Stripe/dollar numbers and the funnel.
    if (e.type === "sale" && e.source === "shark") {
      const brl = toBrl(e.amount, e.currency)
      totals.sharkSales++
      totals.sharkRevenueBrl += brl
      bucket.shark += brl
      recentShark.push({ t: e.t, plan: e.offer ?? "", amount: brl, currency: "BRL" })
      continue
    }

    const country = e.country || "??"
    const c = countries.get(country) ?? { acessos: 0, vendas: 0, faturamento: 0 }
    countries.set(country, c)

    const page = e.kind === "page" ? pageMap.get(e.target) : undefined

    switch (e.type) {
      case "visit": {
        totals.visits++
        bucket.acessos++
        c.acessos++
        const r = redirMap.get(e.target)
        if (r) {
          r.visits++
          if (e.dest === "br") r.br++
          else r.intl++
          r.countries.set(country, (r.countries.get(country) ?? 0) + 1)
        }
        break
      }
      case "view":
        totals.views++
        bucket.acessos++
        c.acessos++
        if (page) page.views++
        break
      case "click":
        totals.clicks++
        if (page) page.clicks++
        break
      case "checkout":
        totals.checkouts++
        if (page) page.checkouts++
        break
      case "back":
        totals.backs++
        backMap.set(e.target, (backMap.get(e.target) ?? 0) + 1)
        if (page) page.backs++
        break
      case "sale": {
        const usd = e.usd ?? toUsd(e.amount, e.currency)
        totals.sales++
        totals.revenueUsd += usd
        bucket.vendas++
        bucket.faturamento += usd
        c.vendas++
        c.faturamento += usd
        if (page) {
          page.sales++
          page.revenueUsd += usd
          const offer = e.offer ?? "?"
          page.offers[offer] = (page.offers[offer] ?? 0) + 1
        }
        recentSales.push({
          t: e.t,
          target: e.target,
          offer: e.offer ?? "",
          amount: e.amount ?? 0,
          amountUsd: usd,
          currency: e.currency ?? "USD",
          country: e.country,
        })
        break
      }
    }
  }

  const focusedPage = target.startsWith("page:") ? config.pages.find((p) => p.slug === target.slice(5)) : undefined

  return {
    range,
    detail: focusedPage ? buildPageDetail(filtered, focusedPage) : undefined,
    totals,
    series: [...series.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, v]) => ({ label: range === "today" ? label : label.slice(8, 10) + "/" + label.slice(5, 7), ...v })),
    backRedirects: [...backMap.entries()]
      .map(([target, count]) => ({ target, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 15),
    pages: [...pageMap.values()].sort((a, b) => b.revenueUsd - a.revenueUsd || b.views - a.views),
    redirectors: [...redirMap.values()]
      .map(({ countries: cs, ...rest }) => ({
        ...rest,
        topCountries: [...cs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([country, count]) => ({ country, count })),
      }))
      .sort((a, b) => b.visits - a.visits),
    countries: [...countries.entries()]
      .map(([country, v]) => ({ country, ...v }))
      .sort((a, b) => b.acessos - a.acessos)
      .slice(0, 15),
    recentSales: recentSales.sort((a, b) => b.t.localeCompare(a.t)).slice(0, 12),
    recentShark: recentShark.sort((a, b) => b.t.localeCompare(a.t)).slice(0, 12),
  }
}
