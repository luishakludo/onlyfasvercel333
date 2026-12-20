import { EXIT_CHAT_SLUGS, defaultExitChat, upsellOfferSchema, type MembersConfig } from "./types"

/**
 * Tudo da área de membros que antes era configurado no painel agora vive aqui, no código.
 * Para mudar o chat de saída, edite `defaultExitChat()` em ./types.ts.
 * Para mudar as ofertas extras, edite a lista `UPSELL_OFFERS` abaixo.
 */
export const UPSELL_OFFERS = [
  upsellOfferSchema.parse({
    id: "vip-priv-en5",
    title: "Desbloqueie o acesso VIP",
    description: "Tudo liberado: fotos e vídeos exclusivos, o conteúdo mais completo e novidades toda semana.",
    targetPage: "priv-en5",
    plan: "vip",
    priceUsd: 9.9,
    oldPriceUsd: 19.9,
    priceBrl: 49.9,
    buttonLabel: "Quero o acesso VIP",
    showOn: ["priv-en5"],
  }),
  upsellOfferSchema.parse({
    id: "vip-priv-en6",
    title: "Desbloqueie o acesso VIP",
    description: "Tudo liberado: fotos e vídeos exclusivos, o conteúdo mais completo e novidades toda semana.",
    targetPage: "priv-en6",
    plan: "vip",
    priceUsd: 9.9,
    oldPriceUsd: 19.9,
    priceBrl: 49.9,
    buttonLabel: "Quero o acesso VIP",
    showOn: ["priv-en6"],
  }),
]

export const MEMBERS_CONFIG: MembersConfig = {
  exitChats: Object.fromEntries(EXIT_CHAT_SLUGS.map((slug) => [slug, { ...defaultExitChat(), enabled: true }])),
  inAppDelivery: [...EXIT_CHAT_SLUGS],
  profiles: {},
  upsell: { enabled: true, offers: UPSELL_OFFERS },
}
