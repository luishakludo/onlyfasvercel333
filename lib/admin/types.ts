export type OfferKey = "vip" | "basic" | "exclusive"

export type OfferPrice = {
  usd: number
  brl: number
  oldUsd?: number
}

export type TemplateId = "priv-en5" | "priv-en6" | "priv-en8" | "priv-en9"

export type PageDesign = "classic" | "inpriv"

// Qual visual da In Priv a página usa: o da /page, o da /page2 ou o da /page3.
export type PageLook = "page" | "page2" | "page3"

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
  look?: PageLook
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
  | "payment_failed"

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
  /** Redirecionador (chat2, chat4, natally...) de onde a pessoa veio. */
  ref?: string
  source?: "shark"
  /** Motivo da falha de pagamento (código curto da Stripe). */
  reason?: string
}

export type MetricsRange = "today" | "yesterday" | "3d" | "7d" | "30d" | "all" | "custom"

/** Período escolhido no painel. `from`/`to` são datas (AAAA-MM-DD, horário de Brasília) usadas só em "custom". */
export type Period = { range: MetricsRange; from?: string; to?: string }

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
  /** Vendas atribuídas a este redirecionador. */
  sales: number
  revenueUsd: number
  topCountries: { country: string; count: number }[]
}

/** Para onde cada redirecionador levou as pessoas e quanto isso vendeu. */
export type OriginMetrics = {
  ref: string
  name: string
  views: number
  checkouts: number
  sales: number
  revenueUsd: number
  /** Páginas de venda que receberam esse tráfego. */
  pages: { slug: string; name: string; views: number; sales: number; revenueUsd: number }[]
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

export type OfferStat = { id: string; label: string; clicks: number; closes: number; checkouts: number; sales: number }

export type SiteStats = {
  /** Pessoas diferentes que abriram alguma página de venda. */
  visitors: number
  /** Pessoas que voltaram em mais de um dia. */
  returning: number
  /** Pessoas que abriram a página e não clicaram em nada. */
  withoutClick: number
  clickers: number
  checkoutPeople: number
  offers: OfferStat[]
  failures: {
    total: number
    people: number
    /** Pessoas que falharam mais de uma vez (tentaram de novo). */
    retried: number
    reasons: { reason: string; count: number }[]
  }
}

export type MetricsResponse = {
  range: MetricsRange
  from?: string
  to?: string
  /** Quando o período é um dia só, o gráfico mostra horas em vez de dias. */
  hourly: boolean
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
    /** Shark (real) já convertida para dólar. */
    sharkRevenueUsd: number
    /** Stripe + Shark, tudo em dólar. */
    totalRevenueUsd: number
    paymentFailures: number
  }
  series: { label: string; acessos: number; vendas: number; faturamento: number; shark: number; total: number }[]
  hours: { hour: number; acessos: number; vendas: number; faturamento: number }[]
  countrySeries: Record<string, { label: string; acessos: number; vendas: number }[]>
  site: SiteStats
  recentShark: { t: string; plan: string; amount: number; currency: string }[]
  backRedirects: { target: string; count: number }[]
  pages: PageMetrics[]
  redirectors: RedirectorMetrics[]
  origins: OriginMetrics[]
  countries: { country: string; acessos: number; vendas: number; faturamento: number }[]
  recentSales: { t: string; target: string; offer: string; amount: number; amountUsd: number; currency: string; country: string; ref?: string }[]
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
