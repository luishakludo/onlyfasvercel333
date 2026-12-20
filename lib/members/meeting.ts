/**
 * Upsell do encontro virtual, mostrado logo depois da compra nas páginas abaixo.
 * Tudo fica aqui no código: preço, páginas e textos. O preço nunca vem do navegador.
 */
export const MEETING_UPSELL = {
  slugs: ["priv-en5", "priv-en6"] as readonly string[],
  priceUsd: 40,
  currency: "USD",
  durationMinutes: 15,
  productName: "Encontro virtual exclusivo",
  copy: {
    eyebrow: "Pagamento confirmado",
    title: "Quer um momento só nosso?",
    body: "Aqui eu falo diretamente com você, sem pressa e do jeitinho que você merece.",
    highlights: ["Encontro virtual de 15 minutos", "Atenção exclusiva só para você", "Vagas limitadas por dia"],
    accept: "Quero meu encontro",
    decline: "Agora não, obrigado",
    safe: "Pagamento seguro. Você só paga se confirmar.",
    previewNotice: "Modo prévia: nenhum pagamento é criado.",
    confirmedTitle: "Encontro confirmado",
    confirmedBody: "Recebi o seu pedido. Vou combinar com você o melhor horário para o nosso encontro.",
  },
}

export function meetingEnabledFor(slug: string) {
  return MEETING_UPSELL.slugs.includes(slug)
}

export const meetingStorageKey = (ref: string) => `meeting-upsell:${ref}`

/** Endereço da tela de entrega da compra original; o parâmetro depende do tipo de referência do pagamento. */
export function deliveryUrl(origin: string, slug: string, ref: string) {
  const param = ref.startsWith("pi_") ? "payment_intent" : ref.startsWith("cs_") ? "session_id" : "paypal_order"
  return `${origin}/entrega?product=${encodeURIComponent(slug)}&${param}=${encodeURIComponent(ref)}`
}
