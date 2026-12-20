import type { PrivLocale } from "@/lib/priv-localization"

/**
 * Upsell do encontro virtual, mostrado logo depois da compra nas páginas abaixo.
 * Preço-base e páginas ficam aqui no código; o valor em cada moeda é calculado no servidor
 * (lib/members/meeting-offer.ts) e nunca vem do navegador.
 */
export const MEETING_UPSELL = {
  slugs: ["priv-en5", "priv-en6"] as readonly string[],
  priceUsd: 40,
  durationMinutes: 15,
}

export type MeetingCopy = {
  productName: string
  eyebrow: string
  title: string
  body: string
  highlights: string[]
  accept: string
  decline: string
  safe: string
  previewNotice: string
  confirmedTitle: string
  confirmedBody: string
  oneTime: string
  minutes: string
  photoAlt: (name: string) => string
  error: string
  reopen: string
}

const MEETING_COPY: Record<PrivLocale, MeetingCopy> = {
  pt: {
    productName: "Encontro virtual exclusivo",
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
    oneTime: "pagamento único",
    minutes: "min",
    photoAlt: (name) => `Foto de ${name}`,
    error: "Não foi possível iniciar o pagamento. Tente novamente.",
    reopen: "Abrir a oferta de novo",
  },
  en: {
    productName: "Exclusive virtual meeting",
    eyebrow: "Payment confirmed",
    title: "Want a moment just for us?",
    body: "I talk to you directly, with no rush, just the way you deserve.",
    highlights: ["15-minute virtual meeting", "Exclusive attention just for you", "Limited spots per day"],
    accept: "I want my meeting",
    decline: "No thanks",
    safe: "Secure payment. You only pay if you confirm.",
    previewNotice: "Preview mode: no payment is created.",
    confirmedTitle: "Meeting confirmed",
    confirmedBody: "I got your request. I'll arrange the best time for our meeting with you.",
    oneTime: "one-time payment",
    minutes: "min",
    photoAlt: (name) => `Photo of ${name}`,
    error: "Could not start the payment. Please try again.",
    reopen: "Open the offer again",
  },
  es: {
    productName: "Encuentro virtual exclusivo",
    eyebrow: "Pago confirmado",
    title: "¿Quieres un momento solo para nosotros?",
    body: "Aquí hablo directamente contigo, sin prisa y como te mereces.",
    highlights: ["Encuentro virtual de 15 minutos", "Atención exclusiva solo para ti", "Cupos limitados por día"],
    accept: "Quiero mi encuentro",
    decline: "Ahora no, gracias",
    safe: "Pago seguro. Solo pagas si confirmas.",
    previewNotice: "Modo vista previa: no se crea ningún pago.",
    confirmedTitle: "Encuentro confirmado",
    confirmedBody: "Recibí tu pedido. Voy a coordinar contigo el mejor horario para nuestro encuentro.",
    oneTime: "pago único",
    minutes: "min",
    photoAlt: (name) => `Foto de ${name}`,
    error: "No se pudo iniciar el pago. Inténtalo de nuevo.",
    reopen: "Abrir la oferta de nuevo",
  },
  hi: {
    productName: "विशेष वर्चुअल मुलाकात",
    eyebrow: "भुगतान की पुष्टि हो गई",
    title: "सिर्फ़ हमारे लिए एक खास पल चाहिए?",
    body: "यहाँ मैं सीधे आपसे बात करती हूँ, बिना जल्दबाज़ी के और आपकी पसंद के अंदाज़ में।",
    highlights: ["15 मिनट की वर्चुअल मुलाकात", "सिर्फ़ आपके लिए खास ध्यान", "हर दिन सीमित स्लॉट"],
    accept: "मुझे अपनी मुलाकात चाहिए",
    decline: "अभी नहीं, धन्यवाद",
    safe: "सुरक्षित भुगतान। पुष्टि करने पर ही भुगतान होगा।",
    previewNotice: "प्रीव्यू मोड: कोई भुगतान नहीं बनता।",
    confirmedTitle: "मुलाकात पक्की हो गई",
    confirmedBody: "मुझे आपका अनुरोध मिल गया है। मैं आपके साथ मुलाकात का सबसे अच्छा समय तय करूँगी।",
    oneTime: "एक बार का भुगतान",
    minutes: "मिनट",
    photoAlt: (name) => `${name} की तस्वीर`,
    error: "भुगतान शुरू नहीं हो सका। कृपया फिर से कोशिश करें।",
    reopen: "ऑफ़र फिर से खोलें",
  },
  zh: {
    productName: "专属线上见面",
    eyebrow: "付款已确认",
    title: "想要一段只属于我们的时光吗？",
    body: "我会直接和你聊，不着急，按你喜欢的方式。",
    highlights: ["15 分钟线上见面", "只为你一个人的专属关注", "每日名额有限"],
    accept: "我要预约见面",
    decline: "暂时不用，谢谢",
    safe: "安全支付，确认后才会扣款。",
    previewNotice: "预览模式：不会创建任何付款。",
    confirmedTitle: "见面已确认",
    confirmedBody: "我已收到你的请求，会与你商定最合适的见面时间。",
    oneTime: "一次性付款",
    minutes: "分钟",
    photoAlt: (name) => `${name}的照片`,
    error: "无法发起付款，请重试。",
    reopen: "重新打开优惠",
  },
}

export const meetingCopy = (locale: PrivLocale): MeetingCopy => MEETING_COPY[locale] ?? MEETING_COPY.en

/** Formato de número e moeda de cada idioma na hora de mostrar o preço. */
export const MEETING_INTL_LOCALE: Record<PrivLocale, string> = {
  pt: "pt-BR",
  en: "en-US",
  es: "es-ES",
  hi: "hi-IN",
  zh: "zh-CN",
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
