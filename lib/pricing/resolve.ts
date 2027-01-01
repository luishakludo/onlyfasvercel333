import { DEFAULT_DOWNSELLS } from "@/lib/admin/defaults"
import type { DownsellKey, OfferKey, SalesPage } from "@/lib/admin/types"
import { niceRound, toMinor, type CurrencyCode } from "./currencies"
import { EXCLUSIVE_VS_VIP, regionalFactor } from "./regional"
import type { Rates } from "./rates"

export const OFFER_IDS = [
  "priv-vip",
  "priv-basic",
  "priv-exclusive",
  "priv-vip-discount",
  "priv-basic-discount",
  "priv-exclusive-discount",
  "priv-exit-vip",
] as const

export type OfferId = (typeof OFFER_IDS)[number]

export type PricingTable = {
  slug: string
  currency: CurrencyCode
  country: string
  offers: Record<OfferId, { minor: number; oldMinor?: number }>
}

const MAIN_KEYS: Partial<Record<OfferId, OfferKey>> = {
  "priv-vip": "vip",
  "priv-basic": "basic",
  "priv-exclusive": "exclusive",
}

const DOWNSELL_KEYS: Partial<Record<OfferId, DownsellKey>> = {
  "priv-vip-discount": "vip",
  "priv-basic-discount": "basic",
  "priv-exclusive-discount": "exclusive",
  "priv-exit-vip": "exit",
}

export const isOfferId = (value: unknown): value is OfferId => OFFER_IDS.includes(value as OfferId)

// Converte um valor em dólar aplicando o fator regional do país.
// EUR e GBP mantêm o mesmo número do dólar (preço de vitrine); sem fator, USD também passa direto.
function convert(usd: number, currency: string, rates: Rates, factor: number) {
  const adjusted = usd * factor
  if (currency === "USD" || currency === "EUR" || currency === "GBP") {
    return factor === 1 ? usd : niceRound(adjusted, currency)
  }
  return niceRound(adjusted * (rates[currency] ?? 1), currency)
}

function amountFor(
  page: SalesPage,
  offerId: OfferId,
  currency: string,
  rates: Rates,
  factor: number,
): { major: number; old: number | undefined } {
  const mainKey = MAIN_KEYS[offerId]
  if (mainKey) {
    const fixed = page.currencyPrices?.[currency]?.[mainKey]
    if (fixed && fixed > 0) return { major: fixed, old: undefined as number | undefined }
    if (mainKey === "exclusive" && factor !== 1) {
      const vip = amountFor(page, "priv-vip", currency, rates, factor).major
      return { major: niceRound(vip * EXCLUSIVE_VS_VIP, currency), old: undefined as number | undefined }
    }
    const price = page.prices[mainKey]
    const old = price.oldUsd ? convert(price.oldUsd, currency, rates, factor) : undefined
    if (currency === "BRL" && price.brl > 0) return { major: price.brl, old }
    return { major: convert(price.usd, currency, rates, factor), old }
  }
  const downsell = (page.downsells ?? DEFAULT_DOWNSELLS)[DOWNSELL_KEYS[offerId] ?? "vip"]
  if (currency === "BRL" && downsell.brl && downsell.brl > 0) {
    return { major: downsell.brl, old: downsell.oldUsd > 0 ? downsell.oldUsd : undefined }
  }
  return {
    major: convert(downsell.usd, currency, rates, factor),
    old: downsell.oldUsd > 0 ? convert(downsell.oldUsd, currency, rates, factor) : undefined,
  }
}

export function resolveOffer(page: SalesPage, offerId: OfferId, currency: CurrencyCode, rates: Rates, country = "") {
  const { major, old } = amountFor(page, offerId, currency, rates, regionalFactor(country))
  return { minor: toMinor(major, currency), oldMinor: old ? toMinor(old, currency) : undefined }
}

export function buildPricingTable(page: SalesPage, currency: CurrencyCode, rates: Rates, country = ""): PricingTable {
  const offers = {} as PricingTable["offers"]
  for (const id of OFFER_IDS) offers[id] = resolveOffer(page, id, currency, rates, country)
  return { slug: page.slug, currency, country, offers }
}

export function minorToUsd(minor: number, currency: string, rates: Rates) {
  const major = currency === "USD" ? minor / 100 : minor / (isZero(currency) ? 1 : 100)
  return major / (rates[currency] ?? 1)
}

const isZero = (currency: string) => toMinor(1, currency) === 1
