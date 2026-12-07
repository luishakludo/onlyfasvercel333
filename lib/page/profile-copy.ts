import type { PrivLocale } from "./localization"

export const CREATOR = {
  name: "Natally Caroline",
  handle: "natallycaroline",
  followers: 52800,
  photos: 190,
  videos: 57,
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
  securePayment: string
  poweredBy: string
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
    securePayment: "100% secure payment",
    poweredBy: "Powered by",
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
    securePayment: "Pago 100% seguro",
    poweredBy: "Procesado por",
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
    securePayment: "Pagamento 100% seguro",
    poweredBy: "Processado por",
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
    securePayment: "100% सुरक्षित भुगतान",
    poweredBy: "संचालित",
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
    securePayment: "100% 安全支付",
    poweredBy: "技术支持",
  },
}
