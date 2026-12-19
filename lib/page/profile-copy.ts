import { BIO_PAGE2 } from "./bio-page2"
import { BIO_PAGE3 } from "./bio-page3"
import type { PrivLocale } from "./localization"

export type Creator = {
  name: string
  handle: string
  followers: number
  photos: number
  videos: number
  /** Custom profile description. When set, it replaces the default translated text for every visitor. */
  bio?: string
}

export const CREATOR: Creator = {
  name: "Natally Caroline",
  handle: "natallycaroline",
  followers: 52800,
  photos: 190,
  videos: 57,
}

const CREATOR_BY_SLUG: Record<string, Creator> = {
  page1: { ...CREATOR, name: "Beatriz Ribeiro", handle: "beatrizribeiro" },
  page2: {
    ...CREATOR,
    name: "Emar B",
    handle: "emarbt",
    followers: 157000,
    bio: BIO_PAGE2.trim(),
  },
  page3: {
    ...CREATOR,
    name: "Emar B",
    handle: "emarbt",
    followers: 32800,
    bio: BIO_PAGE3.trim(),
  },
  page5: {
    ...CREATOR,
    name: "Emar B",
    handle: "emarbt",
    followers: 32800,
    bio: BIO_PAGE3.trim(),
  },
}

export function creatorForSlug(slug: string): Creator {
  return CREATOR_BY_SLUG[slug] ?? CREATOR
}

// Dados salvos no banco (painel) vencem; o que estiver vazio cai no padrão do código.
export function resolveCreator(slug: string, saved?: { name?: string; handle?: string; bio?: string }): Creator {
  const base = creatorForSlug(slug)
  const pick = (value: string | undefined) => (value && value.trim() ? value.trim() : undefined)
  return {
    ...base,
    name: pick(saved?.name) ?? base.name,
    handle: pick(saved?.handle) ?? base.handle,
    bio: pick(saved?.bio) ?? base.bio,
  }
}

type OfferScreenCopy = { eyebrow: string; title: string; body: string; cta: string }

export type OfferCopy = {
  back: string
  close: string
  includedTitle: string
  included: string[]
  regular: string
  today: string
  save: string
  vip: OfferScreenCopy & { bonusTitle: string; bonuses: string[] }
  basic: OfferScreenCopy
  exclusive: OfferScreenCopy
  exit: OfferScreenCopy & { previewLabel: string; leave: string }
}

type ProfileCopy = {
  followers: string
  photos: string
  videos: string
  verifiedLabel: string
  verifiedTitle: string
  verifiedBody: string
  bestSeller: string
  plans: { vip: string; basic: string; exclusive: string }
  includes: string
  details: string
  poweredBy: string
  offer: OfferCopy
}

export const PROFILE_COPY: Record<PrivLocale, ProfileCopy> = {
  en: {
    followers: "followers",
    photos: "photos",
    videos: "videos",
    verifiedLabel: "Verified profile",
    verifiedTitle: "Verified by the platform",
    verifiedBody: "Natally has been on the platform for more than 2 years.",
    bestSeller: "Best seller",
    plans: { vip: "Total VIP Album", basic: "Basic package", exclusive: "Exclusive album" },
    includes: "What you get",
    details: "View details",
    poweredBy: "Powered by",
    offer: {
      back: "Back to the page",
      close: "Close",
      includedTitle: "Everything in the VIP Album",
      included: ["190 photos and 57 videos unlocked", "Every album in a single access", "New content added every day", "Instant access after payment"],
      regular: "Regular price",
      today: "Only today",
      save: "You save",
      vip: {
        eyebrow: "Wait, your bonus is waiting",
        title: "Get the VIP Album and unlock an exclusive bonus",
        body: "Same price, with extra perks that only you get if you join now.",
        bonusTitle: "Bonus included today",
        bonuses: ["Every future standalone release, free", "Early access to new videos before anyone else", "Priority access to new drops"],
        cta: "Yes, I want the VIP + bonus",
      },
      basic: {
        eyebrow: "Special upgrade",
        title: "Take the full VIP Album for the price of the Basic package",
        body: "Skip the small package and get everything for less.",
        cta: "Get the VIP Album",
      },
      exclusive: {
        eyebrow: "Special upgrade",
        title: "Get the full VIP Album for less than the Exclusive album",
        body: "A bigger library, more content, and a lower price.",
        cta: "Get the VIP Album",
      },
      exit: {
        eyebrow: "Wait, don't go yet",
        title: "Here is a preview of what you'll miss",
        body: "Join now and get the full VIP Album at a price you won't see again.",
        previewLabel: "Preview",
        cta: "Get the VIP Album",
        leave: "No thanks, I'll leave",
      },
    },
  },
  es: {
    followers: "seguidores",
    photos: "fotos",
    videos: "videos",
    verifiedLabel: "Perfil verificado",
    verifiedTitle: "Verificada por la plataforma",
    verifiedBody: "Natally lleva más de 2 años en la plataforma.",
    bestSeller: "Más vendido",
    plans: { vip: "Álbum VIP total", basic: "Paquete básico", exclusive: "Álbum exclusivo" },
    includes: "Qué incluye",
    details: "Ver detalles",
    poweredBy: "Procesado por",
    offer: {
      back: "Volver a la página",
      close: "Cerrar",
      includedTitle: "Todo lo que incluye el Álbum VIP",
      included: ["190 fotos y 57 videos desbloqueados", "Todos los álbumes en un solo acceso", "Contenido nuevo cada día", "Acceso inmediato tras el pago"],
      regular: "Precio normal",
      today: "Solo hoy",
      save: "Ahorras",
      vip: {
        eyebrow: "Espera, tu bono te está esperando",
        title: "Lleva el Álbum VIP y desbloquea un bono exclusivo",
        body: "El mismo precio, con ventajas extra que solo recibes si entras ahora.",
        bonusTitle: "Bono incluido hoy",
        bonuses: ["Todos los lanzamientos sueltos futuros, gratis", "Acceso anticipado a videos nuevos antes que nadie", "Acceso prioritario a nuevos lanzamientos"],
        cta: "Sí, quiero el VIP + bono",
      },
      basic: {
        eyebrow: "Mejora especial",
        title: "Lleva el Álbum VIP completo por el precio del Paquete básico",
        body: "Olvida el paquete pequeño y consigue todo por menos.",
        cta: "Quiero el Álbum VIP",
      },
      exclusive: {
        eyebrow: "Mejora especial",
        title: "Lleva el Álbum VIP completo por menos que el Álbum exclusivo",
        body: "Más contenido, una biblioteca más grande y un precio menor.",
        cta: "Quiero el Álbum VIP",
      },
      exit: {
        eyebrow: "Espera, no te vayas aún",
        title: "Mira un adelanto de lo que te vas a perder",
        body: "Entra ahora y lleva el Álbum VIP completo a un precio que no volverás a ver.",
        previewLabel: "Adelanto",
        cta: "Quiero el Álbum VIP",
        leave: "No, gracias, me voy",
      },
    },
  },
  pt: {
    followers: "seguidores",
    photos: "fotos",
    videos: "vídeos",
    verifiedLabel: "Perfil verificado",
    verifiedTitle: "Verificada pela plataforma",
    verifiedBody: "A Natally está há mais de 2 anos na plataforma.",
    bestSeller: "Mais vendido",
    plans: { vip: "Álbum VIP completo", basic: "Pacote básico", exclusive: "Álbum exclusivo" },
    includes: "O que você recebe",
    details: "Ver detalhes",
    poweredBy: "Processado por",
    offer: {
      back: "Voltar para a página",
      close: "Fechar",
      includedTitle: "Tudo que vem no Álbum VIP",
      included: ["190 fotos e 57 vídeos liberados", "Todos os álbuns em um único acesso", "Conteúdo novo todos os dias", "Acesso imediato após o pagamento"],
      regular: "Preço normal",
      today: "Só hoje",
      save: "Você economiza",
      vip: {
        eyebrow: "Espera, seu bônus está te esperando",
        title: "Leve o Álbum VIP e libere um bônus exclusivo",
        body: "O mesmo preço, com vantagens extras que só você recebe entrando agora.",
        bonusTitle: "Bônus incluso hoje",
        bonuses: ["Todo conteúdo avulso que for lançado, grátis", "Acesso antecipado a vídeos novos antes de todo mundo", "Prioridade nos próximos lançamentos"],
        cta: "Sim, quero o VIP + bônus",
      },
      basic: {
        eyebrow: "Upgrade especial",
        title: "Leve o Álbum VIP completo pelo preço do Pacote básico",
        body: "Esqueça o pacote pequeno e leve tudo pagando menos.",
        cta: "Quero o Álbum VIP",
      },
      exclusive: {
        eyebrow: "Upgrade especial",
        title: "Leve o Álbum VIP completo por menos que o Álbum exclusivo",
        body: "Mais conteúdo, uma biblioteca maior e um preço menor.",
        cta: "Quero o Álbum VIP",
      },
      exit: {
        eyebrow: "Espera, não vá embora ainda",
        title: "Veja uma prévia do que você vai perder",
        body: "Entre agora e leve o Álbum VIP completo por um preço que não volta.",
        previewLabel: "Prévia",
        cta: "Quero o Álbum VIP",
        leave: "Não, obrigado, vou sair",
      },
    },
  },
  hi: {
    followers: "फॉलोअर्स",
    photos: "फ़ोटो",
    videos: "वीडियो",
    verifiedLabel: "सत्यापित प्रोफ़ाइल",
    verifiedTitle: "प्लेटफ़ॉर्म द्वारा सत्यापित",
    verifiedBody: "नैटली 2 साल से ज़्यादा समय से प्लेटफ़ॉर्म पर हैं।",
    bestSeller: "बेस्टसेलर",
    plans: { vip: "टोटल VIP एल्बम", basic: "बेसिक पैकेज", exclusive: "एक्सक्लूसिव एल्बम" },
    includes: "आपको क्या मिलेगा",
    details: "विवरण देखें",
    poweredBy: "संचालित",
    offer: {
      back: "पेज पर वापस जाएँ",
      close: "बंद करें",
      includedTitle: "VIP एल्बम में सब कुछ",
      included: ["190 फ़ोटो और 57 वीडियो अनलॉक", "सभी एल्बम एक ही एक्सेस में", "हर दिन नया कंटेंट", "भुगतान के तुरंत बाद एक्सेस"],
      regular: "सामान्य कीमत",
      today: "सिर्फ़ आज",
      save: "आपकी बचत",
      vip: {
        eyebrow: "रुकिए, आपका बोनस इंतज़ार कर रहा है",
        title: "VIP एल्बम लें और एक्सक्लूसिव बोनस पाएँ",
        body: "कीमत वही, साथ में अतिरिक्त फ़ायदे जो सिर्फ़ अभी जुड़ने पर मिलेंगे।",
        bonusTitle: "आज का बोनस",
        bonuses: ["आगे आने वाला हर अलग कंटेंट मुफ़्त", "नए वीडियो सबसे पहले देखने का मौका", "नए रिलीज़ में प्राथमिकता"],
        cta: "हाँ, मुझे VIP + बोनस चाहिए",
      },
      basic: {
        eyebrow: "स्पेशल अपग्रेड",
        title: "बेसिक पैकेज की कीमत में पूरा VIP एल्बम लें",
        body: "छोटा पैकेज छोड़ें और कम में सब कुछ पाएँ।",
        cta: "VIP एल्बम लें",
      },
      exclusive: {
        eyebrow: "स्पेशल अपग्रेड",
        title: "एक्सक्लूसिव एल्बम से कम में पूरा VIP एल्बम लें",
        body: "ज़्यादा कंटेंट, बड़ी लाइब्रेरी और कम कीमत।",
        cta: "VIP एल्बम लें",
      },
      exit: {
        eyebrow: "रुकिए, अभी मत जाइए",
        title: "देखिए आप क्या मिस करने वाले हैं",
        body: "अभी जुड़ें और पूरा VIP एल्बम ऐसी कीमत पर पाएँ जो दोबारा नहीं मिलेगी।",
        previewLabel: "प्रीव्यू",
        cta: "VIP एल्बम लें",
        leave: "नहीं, धन्यवाद, मैं जा रहा हूँ",
      },
    },
  },
  zh: {
    followers: "粉丝",
    photos: "照片",
    videos: "视频",
    verifiedLabel: "已认证主页",
    verifiedTitle: "平台认证",
    verifiedBody: "Natally 已入驻平台超过 2 年。",
    bestSeller: "最畅销",
    plans: { vip: "VIP 全套相册", basic: "基础套餐", exclusive: "专属相册" },
    includes: "包含内容",
    details: "查看详情",
    poweredBy: "技术支持",
    offer: {
      back: "返回主页",
      close: "关闭",
      includedTitle: "VIP 相册包含的全部内容",
      included: ["解锁 190 张照片和 57 个视频", "所有相册一次开通", "每天更新新内容", "付款后立即获得访问权限"],
      regular: "原价",
      today: "仅限今天",
      save: "为你节省",
      vip: {
        eyebrow: "等一下，你的专属福利还在",
        title: "选择 VIP 相册，立即解锁专属福利",
        body: "价格不变，现在加入还能获得额外特权。",
        bonusTitle: "今日赠送",
        bonuses: ["今后发布的单独内容全部免费", "新视频抢先观看", "新内容优先访问"],
        cta: "是的，我要 VIP + 福利",
      },
      basic: {
        eyebrow: "特别升级",
        title: "用基础套餐的价格获得完整 VIP 相册",
        body: "不必只买小套餐，花更少就能拥有全部内容。",
        cta: "获取 VIP 相册",
      },
      exclusive: {
        eyebrow: "特别升级",
        title: "比专属相册更便宜，获得完整 VIP 相册",
        body: "更多内容、更大的资源库、更低的价格。",
        cta: "获取 VIP 相册",
      },
      exit: {
        eyebrow: "等一下，先别走",
        title: "先看看你将错过的内容",
        body: "现在加入，以不会再有的价格获得完整 VIP 相册。",
        previewLabel: "预览",
        cta: "获取 VIP 相册",
        leave: "不了，谢谢，我要离开",
      },
    },
  },
}
