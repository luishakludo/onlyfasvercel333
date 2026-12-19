import { z } from "zod"

/** Do mais barato ao mais completo: um plano libera o próprio conteúdo e o dos planos abaixo dele. */
export const PLANS = ["basic", "exclusive", "vip"] as const
export type Plan = (typeof PLANS)[number]

export const PLAN_LABEL: Record<Plan, string> = { basic: "Básico", exclusive: "Exclusivo", vip: "VIP" }

export const EXIT_CHAT_SLUGS = ["priv-en5", "priv-en6"] as const

export function planRank(plan: Plan) {
  return PLANS.indexOf(plan)
}

export function plansUpTo(plan: Plan): Plan[] {
  return PLANS.slice(0, planRank(plan) + 1)
}

export function isPlan(value: unknown): value is Plan {
  return typeof value === "string" && (PLANS as readonly string[]).includes(value)
}

/** Converte o `offerId` do checkout (priv-vip, priv-basic-discount, priv-exit-vip...) no plano de acesso. */
export function planFromOfferId(offerId: string): Plan {
  if (offerId.includes("basic")) return "basic"
  if (offerId.includes("exclusive")) return "exclusive"
  return "vip"
}

const short = (max: number) => z.string().max(max).default("")

export const chatMessageSchema = z.object({
  id: z.string().min(1).max(40),
  kind: z.enum(["text", "offer"]).default("text"),
  text: short(600),
  title: short(120),
  price: short(40),
  image: short(500),
  buttonLabel: short(60),
  /** Para onde o botão da oferta leva. Vazio = fecha o chat e volta para a página. */
  url: short(500),
})

export const chatReplySchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().min(1).max(80),
  keywords: z.array(z.string().max(60)).max(30).default([]),
  next: z.string().max(40).default(""),
})

export const chatStepSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().max(80).default(""),
  messages: z.array(chatMessageSchema).max(12).default([]),
  replies: z.array(chatReplySchema).max(8).default([]),
  /** Passo usado quando o visitante digita algo que nenhuma resposta reconhece. */
  fallbackNext: short(40),
  /** Passo usado quando o visitante volta a um passo que já viu. */
  revisitNext: short(40),
})

export const exitChatSchema = z.object({
  enabled: z.boolean().default(false),
  botName: z.string().max(60).default("Support"),
  botAvatar: short(500),
  placeholder: z.string().max(80).default("Type a message..."),
  fallbackText: z.string().max(300).default("Sorry, I did not get that. Pick one of the options below."),
  startStep: z.string().max(40).default("start"),
  steps: z.array(chatStepSchema).max(30).default([]),
})

export const upsellOfferSchema = z.object({
  id: z.string().min(1).max(40),
  active: z.boolean().default(true),
  title: z.string().max(100).default(""),
  description: z.string().max(300).default(""),
  image: short(500),
  /** Página (modelo) e plano que o cliente leva ao aceitar a oferta. */
  targetPage: z.string().max(60).default(""),
  plan: z.enum(PLANS).default("vip"),
  priceUsd: z.number().min(0).max(10000).default(0),
  priceBrl: z.number().min(0).max(100000).default(0),
  oldPriceUsd: z.number().min(0).max(10000).default(0),
  buttonLabel: z.string().max(60).default("Quero essa oferta"),
  /** Páginas em que a oferta aparece depois da compra. Vazio = todas. */
  showOn: z.array(z.string().max(60)).max(50).default([]),
})

export const membersConfigSchema = z.object({
  exitChats: z.record(exitChatSchema).default({}),
  upsell: z
    .object({
      enabled: z.boolean().default(false),
      offers: z.array(upsellOfferSchema).max(20).default([]),
    })
    .default({}),
})

export type ChatMessage = z.infer<typeof chatMessageSchema>
export type ChatReply = z.infer<typeof chatReplySchema>
export type ChatStep = z.infer<typeof chatStepSchema>
export type ExitChatConfig = z.infer<typeof exitChatSchema>
export type UpsellOffer = z.infer<typeof upsellOfferSchema>
export type MembersConfig = z.infer<typeof membersConfigSchema>

export function defaultExitChat(): ExitChatConfig {
  return {
    enabled: false,
    botName: "Support",
    botAvatar: "",
    placeholder: "Type a message...",
    fallbackText: "Sorry, I did not get that. Pick one of the options below.",
    startStep: "start",
    steps: [
      {
        id: "start",
        name: "Início",
        messages: [
          { id: "m1", kind: "text", text: "Hey, wait! Before you go...", title: "", price: "", image: "", buttonLabel: "", url: "" },
          { id: "m2", kind: "text", text: "I saved something special for you. Want to see it?", title: "", price: "", image: "", buttonLabel: "", url: "" },
        ],
        replies: [
          { id: "r1", label: "Show me", keywords: ["yes", "sure", "show", "ok", "sim"], next: "offer" },
          { id: "r2", label: "Not now", keywords: ["no", "not", "bye", "nao"], next: "bye" },
        ],
        fallbackNext: "",
        revisitNext: "",
      },
      {
        id: "offer",
        name: "Oferta",
        messages: [
          { id: "m1", kind: "text", text: "Today only: full access at a special price.", title: "", price: "", image: "", buttonLabel: "", url: "" },
          { id: "m2", kind: "offer", text: "Everything unlocked, no extra fees.", title: "Full access", price: "$5.00", image: "", buttonLabel: "Unlock now", url: "" },
        ],
        replies: [{ id: "r1", label: "Maybe later", keywords: ["later", "maybe"], next: "bye" }],
        fallbackNext: "",
        revisitNext: "bye",
      },
      {
        id: "bye",
        name: "Despedida",
        messages: [{ id: "m1", kind: "text", text: "No problem! The offer stays on the page whenever you want it.", title: "", price: "", image: "", buttonLabel: "", url: "" }],
        replies: [],
        fallbackNext: "",
        revisitNext: "",
      },
    ],
  }
}

export function defaultMembersConfig(): MembersConfig {
  return {
    exitChats: Object.fromEntries(EXIT_CHAT_SLUGS.map((slug) => [slug, { ...defaultExitChat(), enabled: true }])),
    upsell: { enabled: false, offers: [] },
  }
}

export function parseMembersConfig(raw: unknown): MembersConfig {
  const parsed = membersConfigSchema.safeParse(raw)
  const base = defaultMembersConfig()
  if (!parsed.success) return base
  return { ...parsed.data, exitChats: { ...base.exitChats, ...parsed.data.exitChats } }
}

export type MemberStatus = "active" | "canceling" | "canceled"

/** Assinatura exibida na área de membros: uma por modelo (página) comprada. */
export type Subscription = {
  slug: string
  modelName: string
  modelHandle: string
  modelAvatar: string
  plan: Plan
  status: MemberStatus
  since: string
  renewsAt: string | null
  endsAt: string | null
  amount: number | null
  currency: string | null
  /** Compra única: acesso sem renovação. */
  oneTime: boolean
  pagePath: string
}

export type ContentKind = "photo" | "video"

export type ContentItem = {
  id: string
  kind: ContentKind
  title: string
  description: string
  collection: string
  plan: Plan
  url: string
}

export type SubscriptionContent = {
  subscription: Subscription
  items: ContentItem[]
  /** Conteúdos de planos acima do atual, que o cliente ainda não vê. */
  locked: { plan: Plan; count: number }[]
}
