import { convertToUsd, type Rates } from "@/lib/pricing/rates"
import type { AdminConfig, AdminEvent, Count, MetricsResponse, OfferStat, PageDetail, Period } from "./types"
import { OFFER_LABELS, pagePath, redirectorPath } from "./types"

// Brazil (America/Sao_Paulo) has no DST, so a fixed -03:00 offset is accurate.
const BR_OFFSET_MS = 3 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

function brDateKey(iso: string) {
  return new Date(new Date(iso).getTime() - BR_OFFSET_MS).toISOString().slice(0, 10)
}

function brHour(iso: string) {
  return new Date(new Date(iso).getTime() - BR_OFFSET_MS).getUTCHours()
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/
const MAX_CUSTOM_DAYS = 366

function todayStartUtc() {
  const nowBr = new Date(Date.now() - BR_OFFSET_MS)
  return Date.UTC(nowBr.getUTCFullYear(), nowBr.getUTCMonth(), nowBr.getUTCDate()) + BR_OFFSET_MS
}

function dayStartUtc(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number)
  return Date.UTC(year, month - 1, day) + BR_OFFSET_MS
}

const isDateKey = (value: string | undefined): value is string =>
  !!value && DATE_KEY.test(value) && !Number.isNaN(dayStartUtc(value))

/** Limites do período em UTC (`end` é exclusivo). Datas inválidas voltam para "7 dias". */
export function periodBounds(period: Period): { start?: string; end?: string; hourly: boolean; period: Period } {
  const today = todayStartUtc()
  const daysBack = (days: number) => new Date(today - days * DAY_MS).toISOString()

  switch (period.range) {
    case "all":
      return { hourly: false, period }
    case "today":
      return { start: daysBack(0), hourly: true, period }
    case "yesterday":
      return { start: daysBack(1), end: daysBack(0), hourly: true, period }
    case "3d":
      return { start: daysBack(2), hourly: false, period }
    case "30d":
      return { start: daysBack(29), hourly: false, period }
    case "custom": {
      if (isDateKey(period.from) && isDateKey(period.to)) {
        const [from, to] = period.from <= period.to ? [period.from, period.to] : [period.to, period.from]
        const startMs = Math.max(dayStartUtc(from), dayStartUtc(to) - (MAX_CUSTOM_DAYS - 1) * DAY_MS)
        const endMs = dayStartUtc(to) + DAY_MS
        return {
          start: new Date(startMs).toISOString(),
          end: new Date(endMs).toISOString(),
          hourly: endMs - startMs <= DAY_MS,
          period: { range: "custom", from, to },
        }
      }
      return { start: daysBack(6), hourly: false, period: { range: "7d" } }
    }
    default:
      return { start: daysBack(6), hourly: false, period: { range: "7d" } }
  }
}

const emptyBucket = () => ({ acessos: 0, vendas: 0, faturamento: 0, shark: 0, total: 0 })
const hourLabel = (hour: number) => `${String(hour).padStart(2, "0")}h`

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

export function aggregate(
  events: AdminEvent[],
  config: AdminConfig,
  periodInput: Period,
  target: string,
  rates: Rates,
): MetricsResponse {
  const { period, hourly, start, end } = periodBounds(periodInput)
  const filtered = target === "all" ? events : events.filter((e) => `${e.kind}:${e.target}` === target)

  const toUsd = (amount = 0, currency = "USD") => convertToUsd(amount, currency, rates)

  const totals = {
    visits: 0,
    views: 0,
    clicks: 0,
    checkouts: 0,
    backs: 0,
    sales: 0,
    revenueUsd: 0,
    sharkSales: 0,
    sharkRevenueBrl: 0,
    sharkRevenueUsd: 0,
    totalRevenueUsd: 0,
    paymentFailures: 0,
  }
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
      { slug: r.slug, name: r.name, path: redirectorPath(r), visits: 0, br: 0, intl: 0, sales: 0, revenueUsd: 0, countries: new Map<string, number>() },
    ]),
  )
  type OriginAcc = { views: number; checkouts: number; sales: number; revenueUsd: number; pages: Map<string, { views: number; sales: number; revenueUsd: number }> }
  const originMap = new Map<string, OriginAcc>()
  const originFor = (ref: string, pageSlug: string) => {
    const origin = originMap.get(ref) ?? { views: 0, checkouts: 0, sales: 0, revenueUsd: 0, pages: new Map() }
    originMap.set(ref, origin)
    const pageStat = origin.pages.get(pageSlug) ?? { views: 0, sales: 0, revenueUsd: 0 }
    origin.pages.set(pageSlug, pageStat)
    return { origin, pageStat }
  }
  const countries = new Map<string, { acessos: number; vendas: number; faturamento: number }>()
  const countryBuckets = new Map<string, Map<string, { acessos: number; vendas: number }>>()
  const series = new Map<string, ReturnType<typeof emptyBucket>>()
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, acessos: 0, vendas: 0, faturamento: 0 }))

  // Gráfico sem buracos: cria todos os pontos do período antes de contar.
  if (hourly) {
    for (let h = 0; h < 24; h++) series.set(hourLabel(h), emptyBucket())
  } else if (start) {
    const first = new Date(start).getTime()
    const last = end ? new Date(end).getTime() : todayStartUtc() + DAY_MS
    for (let t = first; t < last; t += DAY_MS) series.set(brDateKey(new Date(t).toISOString()), emptyBucket())
  }

  const viewVids = new Set<string>()
  const clickVids = new Set<string>()
  const checkoutVids = new Set<string>()
  const vidDays = new Map<string, Set<string>>()
  const failVids = new Map<string, number>()
  const failReasons = new Map<string, number>()
  const offerStats = new Map<string, OfferStat>()
  const offerStat = (id: string) => {
    const found = offerStats.get(id) ?? { id, label: OFFER_LABELS[id] ?? id, clicks: 0, closes: 0, checkouts: 0, sales: 0 }
    offerStats.set(id, found)
    return found
  }

  const recentSales: MetricsResponse["recentSales"] = []

  for (const e of filtered) {
    const bucketKey = hourly ? hourLabel(brHour(e.t)) : brDateKey(e.t)
    const bucket = series.get(bucketKey) ?? emptyBucket()
    series.set(bucketKey, bucket)
    const hourBucket = hours[brHour(e.t)]

    // Vendas da Shark entram em reais à parte, mas também somam no total em dólar.
    if (e.type === "sale" && e.source === "shark") {
      const brl = !e.currency || e.currency.toUpperCase() === "BRL" ? (e.amount ?? 0) : toUsd(e.amount, e.currency) * (rates.BRL ?? 1)
      const usd = toUsd(brl, "BRL")
      totals.sharkSales++
      totals.sharkRevenueBrl += brl
      totals.sharkRevenueUsd += usd
      bucket.shark += brl
      bucket.total += usd
      bucket.vendas++
      hourBucket.vendas++
      hourBucket.faturamento += usd
      recentShark.push({ t: e.t, plan: e.offer ?? "", amount: brl, currency: "BRL" })
      continue
    }

    const country = e.country || "??"
    const c = countries.get(country) ?? { acessos: 0, vendas: 0, faturamento: 0 }
    countries.set(country, c)
    const cb = countryBuckets.get(country) ?? new Map<string, { acessos: number; vendas: number }>()
    countryBuckets.set(country, cb)
    const cPoint = cb.get(bucketKey) ?? { acessos: 0, vendas: 0 }
    cb.set(bucketKey, cPoint)

    const page = e.kind === "page" ? pageMap.get(e.target) : undefined

    switch (e.type) {
      case "visit": {
        totals.visits++
        bucket.acessos++
        hourBucket.acessos++
        c.acessos++
        cPoint.acessos++
        const r = redirMap.get(e.target)
        if (r) {
          r.visits++
          if (e.dest === "br") r.br++
          else r.intl++
          r.countries.set(country, (r.countries.get(country) ?? 0) + 1)
        }
        break
      }
      case "view": {
        totals.views++
        bucket.acessos++
        hourBucket.acessos++
        c.acessos++
        cPoint.acessos++
        if (page) page.views++
        if (page && e.ref) {
          const { origin, pageStat } = originFor(e.ref, e.target)
          origin.views++
          pageStat.views++
        }
        if (e.vid) {
          viewVids.add(e.vid)
          const days = vidDays.get(e.vid) ?? new Set<string>()
          days.add(brDateKey(e.t))
          vidDays.set(e.vid, days)
        }
        break
      }
      case "click":
        totals.clicks++
        if (page) page.clicks++
        if (e.vid) clickVids.add(e.vid)
        if (e.offer) offerStat(e.offer).clicks++
        break
      case "popup_close":
        if (e.offer) offerStat(e.offer).closes++
        break
      case "checkout":
        totals.checkouts++
        if (page) page.checkouts++
        if (page && e.ref) originFor(e.ref, e.target).origin.checkouts++
        if (e.vid) checkoutVids.add(e.vid)
        if (e.offer) offerStat(e.offer).checkouts++
        break
      case "payment_failed": {
        totals.paymentFailures++
        const reason = e.reason || "unknown"
        failReasons.set(reason, (failReasons.get(reason) ?? 0) + 1)
        if (e.vid) failVids.set(e.vid, (failVids.get(e.vid) ?? 0) + 1)
        break
      }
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
        bucket.total += usd
        hourBucket.vendas++
        hourBucket.faturamento += usd
        c.vendas++
        c.faturamento += usd
        cPoint.vendas++
        if (e.offer) offerStat(e.offer).sales++
        if (page) {
          page.sales++
          page.revenueUsd += usd
          const offer = e.offer ?? "?"
          page.offers[offer] = (page.offers[offer] ?? 0) + 1
        }
        if (e.ref) {
          const redirector = redirMap.get(e.ref)
          if (redirector) {
            redirector.sales++
            redirector.revenueUsd += usd
          }
          if (page) {
            const { origin, pageStat } = originFor(e.ref, e.target)
            origin.sales++
            origin.revenueUsd += usd
            pageStat.sales++
            pageStat.revenueUsd += usd
          }
        }
        recentSales.push({
          t: e.t,
          target: e.target,
          offer: e.offer ?? "",
          amount: e.amount ?? 0,
          amountUsd: usd,
          currency: e.currency ?? "USD",
          country: e.country,
          ref: e.ref,
        })
        break
      }
    }
  }

  totals.totalRevenueUsd = totals.revenueUsd + totals.sharkRevenueUsd

  const focusedPage = target.startsWith("page:") ? config.pages.find((p) => p.slug === target.slice(5)) : undefined

  const seriesKeys = [...series.keys()].sort()
  const labelOf = (key: string) => (hourly ? key : `${key.slice(8, 10)}/${key.slice(5, 7)}`)

  const topCountries = [...countries.entries()]
    .map(([country, v]) => ({ country, ...v }))
    .sort((a, b) => b.acessos - a.acessos)
    .slice(0, 15)

  const countrySeries: MetricsResponse["countrySeries"] = {}
  for (const { country } of topCountries) {
    const points = countryBuckets.get(country)
    countrySeries[country] = seriesKeys.map((key) => ({
      label: labelOf(key),
      acessos: points?.get(key)?.acessos ?? 0,
      vendas: points?.get(key)?.vendas ?? 0,
    }))
  }

  return {
    range: period.range,
    from: period.from,
    to: period.to,
    hourly,
    detail: focusedPage ? buildPageDetail(filtered, focusedPage) : undefined,
    totals,
    series: seriesKeys.map((key) => ({ label: labelOf(key), ...series.get(key)! })),
    hours,
    countrySeries,
    site: {
      visitors: viewVids.size,
      returning: [...vidDays.values()].filter((days) => days.size > 1).length,
      withoutClick: [...viewVids].filter((vid) => !clickVids.has(vid)).length,
      clickers: clickVids.size,
      checkoutPeople: checkoutVids.size,
      offers: [...offerStats.values()].sort((a, b) => b.clicks - a.clicks),
      failures: {
        total: totals.paymentFailures,
        people: failVids.size,
        retried: [...failVids.values()].filter((count) => count > 1).length,
        reasons: [...failReasons.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
      },
    },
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
    origins: [...originMap.entries()]
      .map(([ref, o]) => ({
        ref,
        name: redirMap.get(ref)?.name ?? ref,
        views: o.views,
        checkouts: o.checkouts,
        sales: o.sales,
        revenueUsd: o.revenueUsd,
        pages: [...o.pages.entries()]
          .map(([slug, p]) => ({ slug, name: pageMap.get(slug)?.name ?? slug, ...p }))
          .sort((a, b) => b.revenueUsd - a.revenueUsd || b.views - a.views),
      }))
      .sort((a, b) => b.revenueUsd - a.revenueUsd || b.views - a.views),
    countries: topCountries,
    recentSales: recentSales.sort((a, b) => b.t.localeCompare(a.t)).slice(0, 12),
    recentShark: recentShark.sort((a, b) => b.t.localeCompare(a.t)).slice(0, 12),
  }
}
