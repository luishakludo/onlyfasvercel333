import { z } from "zod"

/** Do mais barato ao mais completo: um plano libera o próprio conteúdo e o dos planos abaixo dele. */
export const PLANS = ["basic", "exclusive", "vip"] as const
export type Plan = (typeof PLANS)[number]

export const PLAN_LABEL: Record<Plan, string> = { basic: "Básico", exclusive: "Exclusivo", vip: "VIP" }

export const EXIT_CHAT_SLUGS = ["priv-en5", "priv-en6", "priv-en12", "priv-en13", "priv-en14"] as const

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
  /** Convite que aparece antes do chat, quando o visitante tenta sair. */
  inviteTitle: z.string().max(120).default("Wait, you're leaving already?"),
  inviteText: z.string().max(300).default("I was just about to say hi to you... Do you want to talk to me for a second before you go?"),
  inviteAccept: z.string().max(60).default("Yes, talk to me"),
  inviteDecline: z.string().max(60).default("No, thanks"),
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

export const modelProfileSchema = z.object({
  /** Mensagem que a modelo "manda" no chat do cliente assim que a compra é vinculada. */
  welcome: z.string().max(600).default(""),
})

export const DEFAULT_WELCOME = "Oi amor, que bom que você chegou! Preparei tudo com carinho pra você. Aproveita e me conta o que achou, tá?"

export const membersConfigSchema = z.object({
  exitChats: z.record(exitChatSchema).default({}),
  /** Páginas cuja entrega acontece dentro da In Priv (conta + conteúdo), em vez de um link externo. */
  inAppDelivery: z.array(z.string().max(60)).max(50).default([...EXIT_CHAT_SLUGS]),
  profiles: z.record(modelProfileSchema).default({}),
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

const text = (id: string, body: string): ChatMessage => ({ id, kind: "text", text: body, title: "", price: "", image: "", buttonLabel: "", url: "" })
const reply = (id: string, label: string, next: string, keywords: string[] = []): ChatReply => ({ id, label, keywords, next })

/** Fluxo de recuperação: descobre por que a pessoa ia embora e conduz até a oferta. Cada passo termina com uma pergunta. */
export function defaultExitChat(): ExitChatConfig {
  return {
    enabled: false,
    botName: "Support",
    botAvatar: "",
    placeholder: "Type a message...",
    fallbackText: "Hmm, I didn't get that... pick one of the options below, babe.",
    startStep: "start",
    inviteTitle: "Wait, you're leaving already?",
    inviteText: "I was just about to say hi to you... Do you want to talk to me for a second before you go?",
    inviteAccept: "Yes, talk to me",
    inviteDecline: "No, thanks",
    steps: [
      {
        id: "start",
        name: "Início",
        messages: [text("m1", "Heyyy, you're leaving already?"), text("m2", "I was really happy you came by... Can I ask why you're going?")],
        replies: [
          reply("r1", "Not interested", "notInterested", ["not interested", "no interest", "no", "nope", "nao"]),
          reply("r2", "Not sure yet", "unsure", ["not sure", "unsure", "maybe", "dont know", "don't know", "thinking"]),
          reply("r3", "Too expensive", "price", ["expensive", "price", "money", "cost", "cheap", "broke", "caro"]),
          reply("r4", "Show me a preview", "preview", ["preview", "sample", "see", "show", "teaser", "previa"]),
        ],
        fallbackNext: "unsure",
        revisitNext: "",
      },
      {
        id: "unsure",
        name: "Não tenho certeza",
        messages: [text("m1", "Totally fair, you don't have to decide right now."), text("m2", "Do you want a little sneak peek first, so you know exactly what you'd be getting?")],
        replies: [
          reply("r1", "Yes, show me", "preview", ["yes", "yeah", "sure", "ok", "okay", "show", "sim"]),
          reply("r2", "What's inside?", "inside", ["inside", "what", "include", "content"]),
          reply("r3", "I'm good", "bye", ["no", "good", "nope", "bye"]),
        ],
        fallbackNext: "preview",
        revisitNext: "offer",
      },
      {
        id: "notInterested",
        name: "Sem interesse",
        messages: [text("m1", "Aw, that's okay. Can I be honest with you?"), text("m2", "Almost everyone who leaves here tells me later they wish they'd taken one quick look. Just one look, deal?")],
        replies: [
          reply("r1", "Okay, one look", "preview", ["ok", "okay", "yes", "deal", "sure", "fine", "sim"]),
          reply("r2", "No, thanks", "bye", ["no", "nope", "bye", "nao"]),
        ],
        fallbackNext: "preview",
        revisitNext: "bye",
      },
      {
        id: "price",
        name: "Preço",
        messages: [
          text("m1", "I get it, I really do."),
          text("m2", "That's why I keep a special price just for people who are about to leave. It's the lowest you'll see here."),
          text("m3", "Do you want me to show you?"),
        ],
        replies: [
          reply("r1", "Show me", "offer", ["yes", "show", "ok", "okay", "sure", "sim"]),
          reply("r2", "Still too much", "bye", ["no", "still", "too much", "nope"]),
        ],
        fallbackNext: "offer",
        revisitNext: "offer",
      },
      {
        id: "preview",
        name: "Prévia",
        messages: [
          text("m1", "Okay, here's the deal: inside you get my private photos and videos, the ones I don't post anywhere else."),
          text("m2", "And there's new content every single day. Do you want me to unlock it for you right now?"),
        ],
        replies: [
          reply("r1", "Yes, I want it", "offer", ["yes", "want", "ok", "okay", "sure", "unlock", "sim"]),
          reply("r2", "Maybe later", "bye", ["later", "maybe", "no", "not now"]),
        ],
        fallbackNext: "offer",
        revisitNext: "offer",
      },
      {
        id: "inside",
        name: "O que tem dentro",
        messages: [
          text("m1", "All my albums: photos and videos I never share in public, plus a new drop every day."),
          text("m2", "Want to unlock everything right now?"),
        ],
        replies: [
          reply("r1", "Yes, unlock it", "offer", ["yes", "unlock", "ok", "okay", "sure", "sim"]),
          reply("r2", "Not yet", "bye", ["no", "not yet", "later", "maybe"]),
        ],
        fallbackNext: "offer",
        revisitNext: "offer",
      },
      {
        id: "offer",
        name: "Oferta",
        messages: [
          text("m1", "Okay, I'll make it easy for you. This is your spot, and it's only open while you're here:"),
          { id: "m2", kind: "offer", text: "Full VIP access, everything unlocked.", title: "Full VIP access", price: "", image: "", buttonLabel: "Unlock my access", url: "" },
        ],
        replies: [reply("r1", "Maybe later", "bye", ["later", "maybe", "no", "not now"])],
        fallbackNext: "",
        revisitNext: "bye",
      },
      {
        id: "bye",
        name: "Despedida",
        messages: [text("m1", "No pressure, babe. Your spot stays saved for a few more minutes, come back whenever you want, okay?")],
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
    inAppDelivery: [...EXIT_CHAT_SLUGS],
    profiles: {},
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
  /** Último pagamento aprovado dessa modelo. */
  lastAmount: number | null
  lastCurrency: string | null
  lastPaidAt: string
  /** Mensagem de boas-vindas da modelo, exibida no chat. */
  welcome: string
}

export type ContentKind = "photo" | "video"

/** Postagem aparece no feed e no perfil (com legenda); mídia é o entregável em massa, em grade. */
export type ContentSection = "post" | "media"

export type ContentItem = {
  id: string
  kind: ContentKind
  section: ContentSection
  title: string
  description: string
  collection: string
  plan: Plan
  url: string
  createdAt: string
}

export type FeedPost = {
  id: string
  slug: string
  modelName: string
  modelHandle: string
  modelAvatar: string
  kind: ContentKind
  caption: string
  url: string
  createdAt: string
}

export type SubscriptionContent = {
  subscription: Subscription
  items: ContentItem[]
  /** Conteúdos de planos acima do atual, que o cliente ainda não vê. */
  locked: { plan: Plan; count: number }[]
}
