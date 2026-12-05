import { currencyConfig, type DisplayCurrency } from "@/lib/priv-localization"
import type { MetricsRange, MetricsResponse, AdminConfig, AdminEvent } from "./types"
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

  return {
    range,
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
