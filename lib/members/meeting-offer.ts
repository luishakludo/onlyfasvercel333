import "server-only"
import { currencyForCountry, isSupportedCurrency, niceRound, toMinor, type CurrencyCode } from "@/lib/pricing/currencies"
import { getRates } from "@/lib/pricing/rates"
import { regionalFactor } from "@/lib/pricing/regional"
import { resolveUiLocale, stripeCheckoutLocale, type UiLocale } from "@/lib/i18n/ui-locale"
import { MEETING_UPSELL } from "./meeting"

export type MeetingGeo = { country: string; acceptLanguage: string }

export type MeetingOffer = {
  currency: CurrencyCode
  minor: number
  locale: UiLocale
  /** Idioma da página de pagamento da Stripe (ela não oferece árabe nem hindi: nesses fica no automático). */
  checkoutLocale: ReturnType<typeof stripeCheckoutLocale>
}

export function readMeetingGeo(headers: Headers): MeetingGeo {
  return {
    country: (headers.get("x-vercel-ip-country") ?? "").toUpperCase().slice(0, 2),
    acceptLanguage: headers.get("accept-language") ?? "",
  }
}

/** O idioma segue o país da pessoa e, onde o país não define um, o idioma do navegador. */
export function meetingLocale(geo: MeetingGeo): UiLocale {
  return resolveUiLocale(geo.country, geo.acceptLanguage)
}

/**
 * Cobra na moeda em que a pessoa acabou de pagar; sem ela, na moeda do país.
 * Converte o preço-base em dólar com a mesma regra do checkout normal (EUR e GBP mantêm o número, as demais seguem o câmbio).
 */
export async function resolveMeetingOffer(input: { paidCurrency?: string | null; geo: MeetingGeo }): Promise<MeetingOffer> {
  const paid = (input.paidCurrency ?? "").toUpperCase()
  const currency: CurrencyCode = isSupportedCurrency(paid) ? paid : currencyForCountry(input.geo.country)
  const factor = regionalFactor(input.geo.country)
  const usd = MEETING_UPSELL.priceUsd * factor

  let major = factor === 1 ? usd : niceRound(usd, currency)
  if (currency !== "USD" && currency !== "EUR" && currency !== "GBP") {
    const rates = await getRates()
    major = niceRound(usd * (rates[currency] ?? 1), currency)
  }

  const locale = meetingLocale(input.geo)
  return { currency, minor: toMinor(major, currency), locale, checkoutLocale: stripeCheckoutLocale(locale) }
}
