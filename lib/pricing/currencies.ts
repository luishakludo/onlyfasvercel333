// Moedas que a conta Stripe aceita para cobrança (lista devolvida pela própria Stripe).
// Só país sem moeda aceita (ex.: Gana) cai em USD.
export const STRIPE_CURRENCIES = [
  "AED", "AFN", "ALL", "AMD", "ARS", "AOA", "AUD", "AWG", "AZN", "BAM", "BBD", "BDT", "BGN", "BIF", "BMD", "BND",
  "BOB", "BRL", "BSD", "BWP", "BYN", "BZD", "CAD", "CDF", "CHF", "CLP", "CNY", "COP", "CRC", "CVE", "CZK", "DJF",
  "DKK", "DOP", "DZD", "EGP", "ETB", "EUR", "FJD", "FKP", "GBP", "GEL", "GIP", "GMD", "GNF", "GTQ", "GYD", "HKD",
  "HNL", "HTG", "HUF", "IDR", "ILS", "INR", "ISK", "JMD", "JPY", "KES", "KGS", "KHR", "KMF", "KRW", "KYD", "KZT",
  "LAK", "LBP", "LKR", "LRD", "LSL", "MAD", "MDL", "MGA", "MKD", "MMK", "MNT", "MOP", "MUR", "MVR", "MWK", "MXN",
  "MYR", "MZN", "NAD", "NGN", "NIO", "NOK", "NPR", "NZD", "PAB", "PEN", "PGK", "PHP", "PKR", "PLN", "PYG", "QAR",
  "RON", "RSD", "RUB", "RWF", "SAR", "SBD", "SCR", "SEK", "SGD", "SHP", "SLE", "SOS", "SRD", "SZL", "THB", "TJS",
  "TOP", "TRY", "TTD", "TWD", "TZS", "UAH", "UGX", "USD", "UYU", "UZS", "VND", "VUV", "WST", "XAF", "XCD", "XCG",
  "XOF", "XPF", "YER", "ZAR", "ZMW",
] as const

export type CurrencyCode = (typeof STRIPE_CURRENCIES)[number]

const CURRENCY_SET = new Set<string>(STRIPE_CURRENCIES)

export function isSupportedCurrency(code: string | null | undefined): code is CurrencyCode {
  return !!code && CURRENCY_SET.has(code.toUpperCase())
}

export function normalizeCurrency(code: string | null | undefined): CurrencyCode {
  const upper = (code ?? "").toUpperCase()
  return isSupportedCurrency(upper) ? upper : "USD"
}

// Moedas sem centavos na Stripe: o valor enviado já é a unidade inteira.
const ZERO_DECIMAL = new Set(["BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA", "PYG", "RWF", "VND", "VUV", "XAF", "XOF", "XPF"])
// A Stripe pede o valor com 2 casas, mas só aceita valores inteiros (múltiplos de 100).
const WHOLE_UNITS = new Set(["HUF", "TWD", "ISK", "UGX"])

export const isWholeCurrency = (currency: string) => ZERO_DECIMAL.has(currency) || WHOLE_UNITS.has(currency)
const minorFactor = (currency: string) => (ZERO_DECIMAL.has(currency) ? 1 : 100)

export const toMinor = (major: number, currency: string) => Math.round(major * minorFactor(currency))
export const fromMinor = (minor: number, currency: string) => minor / minorFactor(currency)

// Arredonda para um valor "de vitrine" (ex.: 78,43 -> 78,50), proporcional ao tamanho do número.
export function niceRound(major: number, currency: string) {
  const step = major < 20 ? 0.1 : major < 200 ? 1 : major < 2000 ? 5 : major < 20000 ? 50 : 500
  const rounded = Math.round(major / step) * step
  if (isWholeCurrency(currency)) return Math.max(1, Math.round(rounded))
  return Math.max(0.1, Math.round(rounded * 100) / 100)
}

export function formatMinor(minor: number, currency: string, locale?: string) {
  const whole = isWholeCurrency(currency)
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(fromMinor(minor, currency))
  } catch {
    return `${fromMinor(minor, currency).toFixed(whole ? 0 : 2)} ${currency}`
  }
}

export function currencyLabel(code: string, locale?: string) {
  try {
    const name = new Intl.DisplayNames(locale ? [locale] : undefined, { type: "currency" }).of(code)
    return name ? `${code} · ${name}` : code
  } catch {
    return code
  }
}

const COUNTRIES_BY_CURRENCY: Record<string, string> = {
  EUR: "AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK AD MC SM VA ME XK AX GF GP MQ RE YT PM BL MF",
  USD: "US PR GU VI AS MP EC SV TL FM MH PW TC VG BQ ZW",
  GBP: "GB IM JE GG",
  GIP: "GI",
  SHP: "SH",
  AUD: "AU CX CC NF KI NR TV",
  NZD: "NZ CK NU TK",
  CAD: "CA",
  CHF: "CH LI",
  JPY: "JP",
  KRW: "KR",
  CNY: "CN",
  HKD: "HK",
  MOP: "MO",
  TWD: "TW",
  SGD: "SG",
  MYR: "MY",
  THB: "TH",
  IDR: "ID",
  PHP: "PH",
  VND: "VN",
  INR: "IN",
  PKR: "PK",
  BDT: "BD",
  LKR: "LK",
  NPR: "NP",
  MVR: "MV",
  MMK: "MM",
  KHR: "KH",
  LAK: "LA",
  MNT: "MN",
  BND: "BN",
  KZT: "KZ",
  KGS: "KG",
  UZS: "UZ",
  TJS: "TJ",
  AMD: "AM",
  GEL: "GE",
  AZN: "AZ",
  TRY: "TR",
  ILS: "IL PS",
  AED: "AE",
  SAR: "SA",
  QAR: "QA",
  YER: "YE",
  LBP: "LB",
  EGP: "EG",
  MAD: "MA EH",
  DZD: "DZ",
  NGN: "NG",
  GHS: "GH",
  KES: "KE",
  TZS: "TZ",
  UGX: "UG",
  RWF: "RW",
  BIF: "BI",
  ETB: "ET",
  SOS: "SO",
  DJF: "DJ",
  ZAR: "ZA",
  NAD: "NA",
  LSL: "LS",
  SZL: "SZ",
  BWP: "BW",
  MWK: "MW",
  ZMW: "ZM",
  MZN: "MZ",
  AOA: "AO",
  MGA: "MG",
  MUR: "MU",
  SCR: "SC",
  KMF: "KM",
  CDF: "CD",
  GMD: "GM",
  GNF: "GN",
  LRD: "LR",
  SLE: "SL",
  CVE: "CV",
  XOF: "BJ BF CI GW ML NE SN TG",
  XAF: "CM CF TD CG GQ GA",
  XPF: "PF NC WF",
  XCD: "AG DM GD KN LC VC AI MS",
  BRL: "BR",
  ARS: "AR",
  AFN: "AF",
  BYN: "BY",
  RUB: "RU",
  FKP: "FK",
  XCG: "CW SX",
  MXN: "MX",
  CLP: "CL",
  COP: "CO",
  PEN: "PE",
  BOB: "BO",
  PYG: "PY",
  UYU: "UY",
  GYD: "GY",
  SRD: "SR",
  CRC: "CR",
  GTQ: "GT",
  HNL: "HN",
  NIO: "NI",
  PAB: "PA",
  DOP: "DO",
  HTG: "HT",
  JMD: "JM",
  TTD: "TT",
  BBD: "BB",
  BSD: "BS",
  BZD: "BZ",
  BMD: "BM",
  KYD: "KY",
  AWG: "AW",
  PLN: "PL",
  CZK: "CZ",
  HUF: "HU",
  RON: "RO",
  BGN: "BG",
  RSD: "RS",
  MKD: "MK",
  BAM: "BA",
  ALL: "AL",
  MDL: "MD",
  UAH: "UA",
  ISK: "IS",
  NOK: "NO SJ",
  SEK: "SE",
  DKK: "DK FO GL",
  FJD: "FJ",
  PGK: "PG",
  SBD: "SB",
  TOP: "TO",
  VUV: "VU",
  WST: "WS",
}

const CURRENCY_BY_COUNTRY: Record<string, string> = {}
for (const [currency, countries] of Object.entries(COUNTRIES_BY_CURRENCY)) {
  for (const country of countries.split(" ")) CURRENCY_BY_COUNTRY[country] = currency
}

// País desconhecido ou sem moeda aceita pela Stripe (ex.: Gana) cobra em dólar.
export function currencyForCountry(country: string | null | undefined): CurrencyCode {
  const code = CURRENCY_BY_COUNTRY[(country ?? "").trim().toUpperCase()]
  return normalizeCurrency(code)
}
