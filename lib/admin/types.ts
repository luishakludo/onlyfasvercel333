export type OfferKey = "vip" | "basic" | "exclusive"

export type OfferPrice = {
  usd: number
  brl: number
  oldUsd?: number
}

export type TemplateId = "priv-en5" | "priv-en6" | "priv-en8" | "priv-en9"

export type PageDesign = "classic" | "inpriv"

export type DownsellKey = "vip" | "basic" | "exclusive" | "exit"

// `brl` opcional: quando definido, o real usa o mesmo número do dólar em vez de conversão por câmbio.
export type DownsellPrice = { usd: number; oldUsd: number; brl?: number }

// Preço fixo por moeda (em unidades da própria moeda). Vazio = conversão automática.
export type CurrencyPrices = Record<string, Partial<Record<OfferKey, number>>>

// Todas as mídias da página. Vazio/ausente = usa o visual do template.
export type PageMedia = {
  coverImage?: string
  profileImage?: string
  vipDownsellImage?: string
  basicDownsellVideo?: string
  offerImages?: Partial<Record<OfferKey, string>>
}

// Dados do perfil exibidos no topo da página. Vazio/ausente = usa o padrão do código.
export type PageCreator = { name?: string; handle?: string; bio?: string }

export type SalesPage = {
  slug: string
  name: string
  active: boolean
  builtin: boolean
  template: TemplateId
  design?: PageDesign
  media?: PageMedia
  creator?: PageCreator
  prices: Record<OfferKey, OfferPrice>
  currencyPrices?: CurrencyPrices
  downsells?: Record<DownsellKey, DownsellPrice>
  deliveryLink: string
  deliveryLinkBasic: string
}

export type Redirector = {
  slug: string
  name: string
  active: boolean
  builtin: boolean
  brUrl: string
  intlUrl: string
}

export type AdminConfig = {
  pages: SalesPage[]
  redirectors: Redirector[]
}

export type EventType =
  | "visit"
  | "view"
  | "click"
  | "checkout"
  | "sale"
  | "back"
  | "popup_close"
  | "downsell_view"
  | "downsell_close"

export type AdminEvent = {
  t: string
  type: EventType
  kind: "page" | "redirect"
  target: string
  country: string
  /** Identificador anônimo do visitante, usado só para contar pessoas únicas. */
  vid?: string
  offer?: string
  amount?: number
  currency?: string
  usd?: number
  dest?: "br" | "intl"
  source?: "shark"
}

export type MetricsRange = "today" | "7d" | "30d" | "all"

export type PageMetrics = {
  slug: string
  name: string
  path: string
  views: number
  clicks: number
  checkouts: number
  sales: number
  revenueUsd: number
  backs: number
  offers: Record<string, number>
}

export type RedirectorMetrics = {
  slug: string
  name: string
  path: string
  visits: number
  br: number
  intl: number
  topCountries: { country: string; count: number }[]
}

/** `total` conta todos os eventos; `unique` conta pessoas diferentes (visitantes únicos). */
export type Count = { total: number; unique: number }

export type PlanDetail = {
  id: string
  label: string
  /** Abriu o pop-up do plano. */
  clicks: Count
  /** Abriu o pop-up e fechou sem ir ao checkout. */
  closes: Count
  /** Clicou no botão do plano e abriu o checkout. */
  checkouts: Count
  sales: number
  /** Abriu o checkout e não comprou. */
  abandoned: number
}

export type DownsellDetail = {
  id: string
  label: string
  shown: Count
  closed: Count
  checkouts: Count
  sales: number
  abandoned: number
}

export type CountryDetail = {
  country: string
  views: Count
  clicks: Count
  checkouts: Count
  sales: number
  backs: number
}

export type PageDetail = {
  slug: string
  name: string
  views: Count
  clicks: Count
  checkouts: Count
  sales: number
  backs: Count
  plans: PlanDetail[]
  downsells: DownsellDetail[]
  countries: CountryDetail[]
}

export type MetricsResponse = {
  range: MetricsRange
  detail?: PageDetail
  totals: {
    visits: number
    views: number
    clicks: number
    checkouts: number
    backs: number
    sales: number
    revenueUsd: number
    sharkSales: number
    sharkRevenueBrl: number
  }
  series: { label: string; acessos: number; vendas: number; faturamento: number; shark: number }[]
  recentShark: { t: string; plan: string; amount: number; currency: string }[]
  backRedirects: { target: string; count: number }[]
  pages: PageMetrics[]
  redirectors: RedirectorMetrics[]
  countries: { country: string; acessos: number; vendas: number; faturamento: number }[]
  recentSales: { t: string; target: string; offer: string; amount: number; amountUsd: number; currency: string; country: string }[]
}

export const OFFER_KEYS: OfferKey[] = ["vip", "basic", "exclusive"]

export const OFFER_LABELS: Record<string, string> = {
  "priv-vip": "VIP",
  "priv-basic": "Básico",
  "priv-exclusive": "Exclusivo",
  "priv-vip-discount": "VIP (desconto)",
  "priv-basic-discount": "Básico (desconto)",
  "priv-exclusive-discount": "Exclusivo (desconto)",
  "priv-exit-vip": "VIP (saída)",
}

export function pagePath(page: Pick<SalesPage, "slug" | "builtin">) {
  return page.builtin ? `/${page.slug}` : `/p/${page.slug}`
}

export function redirectorPath(r: Pick<Redirector, "slug" | "builtin">) {
  return r.builtin ? `/${r.slug}` : `/r/${r.slug}`
}
