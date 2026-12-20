import { EXIT_CHAT_SLUGS, defaultExitChat, type MembersConfig, type UpsellOffer } from "./types"

/**
 * Tudo da área de membros que antes era configurado no painel agora vive aqui, no código.
 * Para mudar o chat de saída, edite `defaultExitChat()` em ./types.ts.
 * Ofertas de upgrade (ex.: VIP) ficam nesta lista; vazia = nenhuma oferta extra é mostrada.
 * O upsell do encontro virtual (US$ 40) é separado e fica em ./meeting.ts.
 */
export const UPSELL_OFFERS: UpsellOffer[] = []

export const MEMBERS_CONFIG: MembersConfig = {
  exitChats: Object.fromEntries(EXIT_CHAT_SLUGS.map((slug) => [slug, { ...defaultExitChat(), enabled: true }])),
  inAppDelivery: [...EXIT_CHAT_SLUGS],
  profiles: {},
  upsell: { enabled: false, offers: UPSELL_OFFERS },
}
