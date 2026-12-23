import "server-only"

// Câmbio de reserva (1 USD = X) caso a cotação ao vivo esteja indisponível.
const FALLBACK_RATES: Record<string, number> = {
  USD: 1, EUR: 0.92, GBP: 0.79, BRL: 5.2, CLP: 950, MXN: 20.8, INR: 102.5, CNY: 7.3, CAD: 1.37, AUD: 1.52,
  NZD: 1.65, CHF: 0.88, JPY: 150, KRW: 1350, HKD: 7.8, SGD: 1.35, MYR: 4.7, THB: 36, IDR: 16000, PHP: 57,
  VND: 25000, TWD: 32, PLN: 4, CZK: 23, HUF: 360, RON: 4.6, BGN: 1.8, SEK: 10.5, NOK: 10.7, DKK: 6.9, ISK: 138,
  TRY: 33, ILS: 3.7, AED: 3.67, SAR: 3.75, QAR: 3.64, EGP: 48, MAD: 10, NGN: 1500, KES: 129, ZAR: 18.5,
  COP: 4000, PEN: 3.75, UYU: 40, BOB: 6.9, PYG: 7500, CRC: 510, GTQ: 7.7, DOP: 58, PAB: 1, JMD: 157, UAH: 40,
  PKR: 280, BDT: 117, LKR: 300, KZT: 470, GEL: 2.7, AMD: 390, AZN: 1.7,
  ARS: 1200, ALL: 92, AFN: 70, BYN: 3.3, RUB: 92, FKP: 0.79, XCG: 1.79,
  AOA: 900, AWG: 1.79, BAM: 1.8, BBD: 2, BIF: 2900, BMD: 1, BND: 1.35, BSD: 1, BWP: 13.7, BZD: 2, CDF: 2800,
  CVE: 101, DJF: 178, FJD: 2.25, GIP: 0.79, GMD: 70, GNF: 8600, GYD: 209, HNL: 25, HTG: 131, KGS: 87, KHR: 4100,
  KMF: 450, KYD: 0.83, LAK: 21000, LBP: 89500, LRD: 190, LSL: 18.5, MDL: 17.8, MGA: 4500, MKD: 56.5, MMK: 2100,
  MNT: 3400, MOP: 8, MUR: 46, MVR: 15.4, MWK: 1730, MZN: 64, NAD: 18.5, NIO: 36.8, NPR: 134, PGK: 4, RSD: 108,
  RWF: 1400, SBD: 8.4, SCR: 14, SHP: 0.79, SLE: 22.7, SOS: 570, SRD: 36, SZL: 18.5, TJS: 10.6, TOP: 2.4, TTD: 6.8,
  TZS: 2600, UGX: 3700, UZS: 12800, VUV: 119, WST: 2.8, XAF: 600, XCD: 2.7, XOF: 600, XPF: 110, YER: 250, ZMW: 27,
}

export type Rates = Record<string, number>

let memory: { at: number; rates: Rates } | null = null

export async function getRates(): Promise<Rates> {
  if (memory && Date.now() - memory.at < 60 * 60 * 1000) return memory.rates
  try {
    const response = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(2500),
    })
    if (response.ok) {
      const json = (await response.json()) as { rates?: Rates }
      if (json.rates && typeof json.rates.EUR === "number") {
        const rates = { ...FALLBACK_RATES, ...json.rates, USD: 1 }
        memory = { at: Date.now(), rates }
        return rates
      }
    }
  } catch {
    // usa o câmbio de reserva
  }
  return FALLBACK_RATES
}

/** Converte um valor na moeda dada para dólar. Moeda sem cotação conhecida devolve 0 em vez de inflar o total. */
export function convertToUsd(amount: number, currency: string, rates: Rates): number {
  const rate = rates[currency.toUpperCase()]
  return rate && rate > 0 ? amount / rate : 0
}
