import { creatorForSlug } from "@/lib/page/profile-copy"
import { defaultMedia } from "./templates"
import type { OfferKey, OfferPrice, AdminConfig, Redirector, SalesPage, DownsellKey, DownsellPrice } from "./types"

export function defaultCreator(slug: string): NonNullable<SalesPage["creator"]> {
  const { name, handle, bio } = creatorForSlug(slug)
  return { name, handle, bio: bio ?? "" }
}

export const DEFAULT_PRICES: Record<OfferKey, OfferPrice> = {
  vip: { usd: 15, brl: 20, oldUsd: 49.99 },
  basic: { usd: 9.6, brl: 9.6 },
  exclusive: { usd: 13.9, brl: 18 },
}

export const DISCOUNT_PRICES_USD: Record<string, number> = {
  "priv-vip-discount": 5,
  "priv-basic-discount": 2.99,
  "priv-exclusive-discount": 6,
  "priv-exit-vip": 3,
}

export const DEFAULT_DOWNSELLS: Record<DownsellKey, DownsellPrice> = {
  vip: { usd: 5, oldUsd: 10 },
  basic: { usd: 2.99, oldUsd: 3.6 },
  exclusive: { usd: 6, oldUsd: 10 },
  exit: { usd: 3, oldUsd: 10 },
}

const PAGE_PRICES: Record<OfferKey, OfferPrice> = {
  vip: { usd: 20, brl: 20, oldUsd: 49.99 },
  basic: { usd: 13.9, brl: 13.9 },
  exclusive: { usd: 18, brl: 18 },
}

const PAGE1_PRICES: Record<OfferKey, OfferPrice> = {
  vip: { usd: 15, brl: 15, oldUsd: 49.99 },
  basic: { usd: 9.6, brl: 9.6 },
  exclusive: { usd: 13.9, brl: 13.9 },
}

const PAGE2_PRICES: Record<OfferKey, OfferPrice> = {
  vip: { usd: 4.9, brl: 4.9, oldUsd: 49.99 },
  basic: { usd: 3, brl: 3 },
  exclusive: { usd: 4, brl: 4 },
}

const PAGE3_PRICES: Record<OfferKey, OfferPrice> = {
  vip: { usd: 4.9, brl: 4.9, oldUsd: 49.99 },
  basic: { usd: 3, brl: 3 },
  exclusive: { usd: 4, brl: 4 },
}

const PAGE4_PRICES: Record<OfferKey, OfferPrice> = {
  vip: { usd: 10, brl: 20, oldUsd: 29.99 },
  basic: { usd: 5, brl: 3 },
  exclusive: { usd: 8, brl: 10 },
}

// vip: mesmo preço com bônus; basic/exclusive: VIP pelo valor do pacote; exit: oferta ao tentar sair.
const PAGE_DOWNSELLS: Record<DownsellKey, DownsellPrice> = {
  vip: { usd: 20, oldUsd: 49.99, brl: 20 },
  basic: { usd: 13.9, oldUsd: 20, brl: 13.9 },
  exclusive: { usd: 15, oldUsd: 20, brl: 15 },
  exit: { usd: 12.9, oldUsd: 20, brl: 12.9 },
}

// Preços fixos em euro: vip 15, basic 9,60, exclusive 13,90.
const EUR_PRICES: NonNullable<SalesPage["currencyPrices"]> = {
  EUR: { vip: 15, basic: 9.6, exclusive: 13.9 },
}

const builtinPage = (
  slug: string,
  template: SalesPage["template"],
  deliveryLink: string,
  deliveryLinkBasic: string,
  design: SalesPage["design"] = "classic",
  prices: Record<OfferKey, OfferPrice> = DEFAULT_PRICES,
  downsells: Record<DownsellKey, DownsellPrice> = DEFAULT_DOWNSELLS,
): SalesPage => ({
  slug,
  name: slug,
  active: true,
  builtin: true,
  template,
  design,
  media: defaultMedia(template, slug),
  creator: defaultCreator(slug),
  prices: structuredClone(prices),
  currencyPrices: {},
  downsells: structuredClone(downsells),
  deliveryLink,
  deliveryLinkBasic,
})

export const BUILTIN_PAGES: SalesPage[] = [
  builtinPage("page", "priv-en5", "https://t.me/+ZPkv-9wuams2OWMx", "https://t.me/+ZPkv-9wuams2OWMx", "inpriv", PAGE_PRICES, PAGE_DOWNSELLS),
  builtinPage("page1", "priv-en6", "https://t.me/+r1wJP767rDA0Mjcx", "https://t.me/+7UKq9MZYma5iN2Ux", "inpriv", PAGE1_PRICES, PAGE_DOWNSELLS),
  builtinPage("page2", "priv-en6", "https://t.me/+r1wJP767rDA0Mjcx", "https://t.me/+7UKq9MZYma5iN2Ux", "inpriv", PAGE2_PRICES, PAGE_DOWNSELLS),
  builtinPage("page3", "priv-en6", "https://t.me/+r1wJP767rDA0Mjcx", "https://t.me/+7UKq9MZYma5iN2Ux", "inpriv", PAGE3_PRICES, PAGE_DOWNSELLS),
  builtinPage("page4", "priv-en6", "https://t.me/+r1wJP767rDA0Mjcx", "https://t.me/+7UKq9MZYma5iN2Ux", "classic", PAGE4_PRICES, PAGE_DOWNSELLS),
  {
    ...builtinPage("page5", "priv-en6", "https://t.me/+r1wJP767rDA0Mjcx", "https://t.me/+7UKq9MZYma5iN2Ux", "inpriv", PAGE3_PRICES, PAGE_DOWNSELLS),
    name: "Livia",
  },
  { ...builtinPage("priv-en5", "priv-en5", "https://t.me/+ZPkv-9wuams2OWMx", "https://t.me/+ZPkv-9wuams2OWMx"), currencyPrices: structuredClone(EUR_PRICES) },
  { ...builtinPage("priv-en6", "priv-en6", "https://t.me/+r1wJP767rDA0Mjcx", "https://t.me/+7UKq9MZYma5iN2Ux"), currencyPrices: structuredClone(EUR_PRICES) },
  builtinPage("priv-en8", "priv-en8", "https://t.me/+r1wJP767rDA0Mjcx", "https://t.me/+7UKq9MZYma5iN2Ux"),
  { ...builtinPage("priv-en12", "priv-en6", "https://t.me/+r1wJP767rDA0Mjcx", "https://t.me/+7UKq9MZYma5iN2Ux"), currencyPrices: structuredClone(EUR_PRICES) },
  { ...builtinPage("priv-en13", "priv-en6", "https://t.me/+r1wJP767rDA0Mjcx", "https://t.me/+7UKq9MZYma5iN2Ux"), currencyPrices: structuredClone(EUR_PRICES) },
  { ...builtinPage("priv-en14", "priv-en5", "https://t.me/+ZPkv-9wuams2OWMx", "https://t.me/+ZPkv-9wuams2OWMx"), currencyPrices: structuredClone(EUR_PRICES) },
  builtinPage("priv-en9", "priv-en9", "https://t.me/+ZPkv-9wuams2OWMx", "https://t.me/+ZPkv-9wuams2OWMx"),
]

const builtinRedirector = (slug: string, brUrl: string, intlUrl: string, name = slug): Redirector => ({
  slug,
  name,
  active: true,
  builtin: true,
  brUrl,
  intlUrl,
})

export const BUILTIN_REDIRECTORS: Redirector[] = [
  builtinRedirector("chat", "https://t.me/pretinhageovannabot", "/en"),
  builtinRedirector("chat1", "https://t.me/natyprivbot", "/priv-en5"),
  builtinRedirector("chat2", "https://t.me/beatrizalbinabot", "/priv-en6"),
  builtinRedirector("chat3", "https://t.me/isabelaalbinabot", "/priv-en6"),
  builtinRedirector("chat4", "https://t.me/isabelaalbinabot", "/priv-en13"),
  builtinRedirector("chat5", "https://t.me/nadiazedabot", "/priv-en12", "Nadia"),
  builtinRedirector("natally", "https://t.me/albinaruivabot", "/priv-en5"),
  builtinRedirector("natally2", "https://t.me/natallyazedabot", "/priv-en14"),
  builtinRedirector("natally3", "https://t.me/natallysunbot", "/priv-en9"),
  builtinRedirector("nayane", "https://t.me/negaalbinabot", "/priv-en4"),
]

export const BUILTIN_REDIRECTOR_SLUGS = BUILTIN_REDIRECTORS.map((r) => r.slug)
export const BUILTIN_PAGE_SLUGS = BUILTIN_PAGES.map((p) => p.slug)

export function defaultConfig(): AdminConfig {
  return {
    pages: structuredClone(BUILTIN_PAGES),
    redirectors: structuredClone(BUILTIN_REDIRECTORS),
  }
}
