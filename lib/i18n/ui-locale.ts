/** Idiomas da jornada pós-compra (entrega, encontro e avisos). Independe do PrivLocale do checkout. */
export const UI_LOCALES = ["pt", "en", "es", "de", "fr", "it", "nl", "pl", "ru", "tr", "ar", "ja", "ko", "zh", "hi", "id"] as const

export type UiLocale = (typeof UI_LOCALES)[number]

const LOCALE_SET = new Set<string>(UI_LOCALES)

export const isUiLocale = (value: string): value is UiLocale => LOCALE_SET.has(value)

export const RTL_LOCALES: readonly UiLocale[] = ["ar"]

export const textDirection = (locale: UiLocale) => (RTL_LOCALES.includes(locale) ? "rtl" : "ltr")

/** Formato de número e moeda de cada idioma na hora de mostrar preços. */
export const INTL_LOCALE: Record<UiLocale, string> = {
  pt: "pt-BR",
  en: "en-US",
  es: "es-ES",
  de: "de-DE",
  fr: "fr-FR",
  it: "it-IT",
  nl: "nl-NL",
  pl: "pl-PL",
  ru: "ru-RU",
  tr: "tr-TR",
  ar: "ar-EG",
  ja: "ja-JP",
  ko: "ko-KR",
  zh: "zh-CN",
  hi: "hi-IN",
  id: "id-ID",
}

/** Idiomas que a página de pagamento da Stripe aceita; árabe e hindi ficam no automático (pelo navegador). */
const STRIPE_LOCALE: Partial<Record<UiLocale, "pt" | "en" | "es" | "de" | "fr" | "it" | "nl" | "pl" | "ru" | "tr" | "ja" | "ko" | "zh" | "id">> = {
  pt: "pt",
  en: "en",
  es: "es",
  de: "de",
  fr: "fr",
  it: "it",
  nl: "nl",
  pl: "pl",
  ru: "ru",
  tr: "tr",
  ja: "ja",
  ko: "ko",
  zh: "zh",
  id: "id",
}

export const stripeCheckoutLocale = (locale: UiLocale) => STRIPE_LOCALE[locale] ?? "auto"

const COUNTRY_LOCALE: Record<string, UiLocale> = {}
function assign(locale: UiLocale, countries: string) {
  for (const code of countries.split(" ")) COUNTRY_LOCALE[code] = locale
}

assign("pt", "BR PT AO MZ CV GW ST TL")
assign("es", "MX ES AR CL CO PE VE EC UY PY BO CR PA DO GT HN SV NI CU GQ PR")
assign("de", "DE AT LI")
assign("fr", "FR MC SN CI CM CD ML BF NE TG BJ GN MG HT GA CG DJ LU")
assign("it", "IT SM VA")
assign("nl", "NL SR")
assign("pl", "PL")
assign("ru", "RU BY KZ KG")
assign("tr", "TR")
assign("ar", "SA AE EG MA DZ TN LY IQ JO LB SY KW QA BH OM YE SD PS MR")
assign("ja", "JP")
assign("ko", "KR")
assign("zh", "CN TW HK MO")
assign("hi", "IN")
assign("id", "ID")

// Países com mais de um idioma: o idioma do navegador decide e, se não bater, vale o padrão daqui.
const MULTILINGUAL_DEFAULT: Record<string, UiLocale> = { CH: "de", BE: "nl", CA: "en" }

/** Lê o Accept-Language em ordem de preferência e devolve o primeiro idioma que temos. */
export function languageFromHeader(acceptLanguage: string): UiLocale | null {
  const tags = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=")
      return { tag: tag.toLowerCase(), q: q ? Number.parseFloat(q) || 0 : 1 }
    })
    .filter((item) => item.tag && item.tag !== "*")
    .sort((a, b) => b.q - a.q)

  for (const { tag } of tags) {
    const base = tag.split("-")[0]
    if (base === "nb" || base === "nn") continue
    if (isUiLocale(base)) return base
  }
  return null
}

/**
 * O idioma segue o país. Em país sem idioma próprio nosso (EUA, Reino Unido, Suíça...) ou
 * multilíngue, vale o idioma do navegador; sem nenhum dos dois, inglês.
 */
export function resolveUiLocale(country: string | null | undefined, acceptLanguage = ""): UiLocale {
  const code = (country ?? "").trim().toUpperCase()
  const browser = languageFromHeader(acceptLanguage)
  if (code in MULTILINGUAL_DEFAULT) return browser ?? MULTILINGUAL_DEFAULT[code]
  return COUNTRY_LOCALE[code] ?? browser ?? "en"
}
