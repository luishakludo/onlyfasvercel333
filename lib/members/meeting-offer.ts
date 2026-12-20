import "server-only"
import { currencyForCountry, isSupportedCurrency, niceRound, toMinor, type CurrencyCode } from "@/lib/pricing/currencies"
import { getRates } from "@/lib/pricing/rates"
import { resolvePrivLocalization, type PrivLocale } from "@/lib/priv-localization"
import { MEETING_UPSELL } from "./meeting"

export type MeetingGeo = { country: string; acceptLanguage: string }

export type MeetingOffer = {
  currency: CurrencyCode
  minor: number
  locale: PrivLocale
  /** Idioma da página de pagamento da Stripe (ela não oferece hindi). */
  checkoutLocale: "en" | "es" | "pt" | "zh" | "auto"
}

export function readMeetingGeo(headers: Headers): MeetingGeo {
  return {
    country: (headers.get("x-vercel-ip-country") ?? "").toUpperCase().slice(0, 2),
    acceptLanguage: headers.get("accept-language") ?? "",
  }
}

/** Mesmo idioma que o checkout normal usa: segue o país e, sem país, o idioma do navegador. */
export function meetingLocale(geo: MeetingGeo): PrivLocale {
  const browserLanguage = geo.acceptLanguage.split(",")[0]?.split(";")[0]?.trim() || "en"
  return resolvePrivLocalization(geo.country, browserLanguage).locale
}

/**
 * Cobra na moeda em que a pessoa acabou de pagar; sem ela, na moeda do país.
 * Converte os US$ 40 com a mesma regra do checkout normal (EUR e GBP mantêm o número, as demais seguem o câmbio).
 */
export async function resolveMeetingOffer(input: { paidCurrency?: string | null; geo: MeetingGeo }): Promise<MeetingOffer> {
  const paid = (input.paidCurrency ?? "").toUpperCase()
  const currency: CurrencyCode = isSupportedCurrency(paid) ? paid : currencyForCountry(input.geo.country)
  const usd = MEETING_UPSELL.priceUsd

  let major = usd
  if (currency !== "USD" && currency !== "EUR" && currency !== "GBP") {
    const rates = await getRates()
    major = niceRound(usd * (rates[currency] ?? 1), currency)
  }

  const locale = meetingLocale(input.geo)
  return { currency, minor: toMinor(major, currency), locale, checkoutLocale: locale === "hi" ? "auto" : locale }
}
