"use client"

import { useRef, useState } from "react"
import { CheckoutModal } from "./checkout-modal"
import { useExitRedirect } from "@/lib/landing/use-exit-redirect"
import type { OrderBump } from "@/lib/supabase/use-models"

type PrivacyPost = {
  id: string
  type: "image" | "video"
  url: string
  blur?: boolean
  likes?: string
  imagesCount?: number
  videosCount?: number
  /** Título/legenda curta exibida abaixo da foto (estilo Instagram) */
  caption?: string
}

type PrivacyPageData = {
  username: string
  handle: string
  bio: string
  avatar: string
  coverImage: string
  isVerified: boolean
  stats: {
    photos: number
    videos: number
    locked: number
    likes: string
  }
  socialLinks: {
    instagram?: string
    twitter?: string
    tiktok?: string
  }
  subscriptions: {
    id: string
    name: string
    price: string
    discount?: string
    badge?: string
  }[]
  // Id do plano principal (destaque no topo). Se ausente, usa o primeiro da lista.
  principalId?: string
  // Quando false, esconde o título "Promoções" e mostra os demais planos soltos abaixo do principal.
  promoEnabled?: boolean
  postsCount: number
  mediasCount: number
  posts: PrivacyPost[]
  gridSize: number
  medias: { id: string; url: string; type?: "image" | "video"; blur: boolean }[]
  colors: {
    background: string
    text: string
    subtext: string
    accent: string
    cardBg: string
  }
  // Checkout / PIX
  modelId?: string
  // Força uma gateway específica nesta página (ex.: /nescau sempre na AtenasPay).
  forceGateway?: "nexuspag" | "hyzepay"
  orderBumps?: OrderBump[]
  checkout?: {
    title: string
    subtitle: string
    mode?: "completo" | "direto"
    queueEnabled?: boolean
    queueHours?: number
    queueReason?: string
    priorityEnabled?: boolean
    priorityPrice?: string
    priorityText?: string
    callUpsellEnabled?: boolean
    callUpsellPrice?: string
    callUpsellTitle?: string
    callUpsellDescription?: string
    deliverableEnabled?: boolean
    deliverableTitle?: string
    deliverableDescription?: string
    deliverableButtonText?: string
    deliverableButtonUrl?: string
  }
}

// Inline SVG icons to avoid external library breakage
const IconLock = ({ className = "w-5 h-5" }: { className?: string; strokeWidth?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="currentColor" className={className}>
    <path d="M256.1 32c53 0 96 43 96 96l0 64-192 0 0-64c0-53 43-96 96-96zm-128 96l0 64-16 0c-44.2 0-80 35.8-80 80l0 160c0 44.2 35.8 80 80 80l288 0c44.2 0 80-35.8 80-80l0-160c0-44.2-35.8-80-80-80l-16 0 0-64c0-70.7-57.3-128-128-128s-128 57.3-128 128zm-16 96l288 0c26.5 0 48 21.5 48 48l0 160c0 26.5-21.5 48-48 48l-288 0c-26.5 0-48-21.5-48-48l0-160c0-26.5 21.5-48 48-48zm160 88c0-8.8-7.2-16-16-16s-16 7.2-16 16l0 80c0 8.8 7.2 16 16 16s16-7.2 16-16l0-80z" />
  </svg>
)

const IconHeart = ({ className = "w-5 h-5" }: { className?: string; strokeWidth?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="currentColor" className={className}>
    <path d="M244 130.6l-12-13.5-4.2-4.7c-26-29.2-65.3-42.8-103.8-35.8c-53.3 9.7-92 56.1-92 110.3v3.5c0 32.3 13.4 63.1 37.1 85.1L253 446.8c.8 .7 1.9 1.2 3 1.2s2.2-.4 3-1.2L443 275.5c23.6-22 37-52.8 37-85.1v-3.5c0-54.2-38.7-100.6-92-110.3c-38.5-7-77.8 6.6-103.8 35.8l-4.2 4.7-12 13.5c-3 3.4-7.4 5.4-12 5.4s-8.9-2-12-5.4zm34.9-57.1C311 48.4 352.7 37.7 393.7 45.1C462.2 57.6 512 117.3 512 186.9v3.5c0 36-13.1 70.6-36.6 97.5c-3.4 3.8-6.9 7.5-10.7 11l-184 171.3c-.8 .8-1.7 1.5-2.6 2.2c-6.3 4.9-14.1 7.5-22.1 7.5c-9.2 0-18-3.5-24.8-9.7L47.2 299c-3.8-3.5-7.3-7.2-10.7-11C13.1 261 0 226.4 0 190.4v-3.5C0 117.3 49.8 57.6 118.3 45.1c40.9-7.4 82.6 3.2 114.7 28.4c6.7 5.3 13 11.1 18.7 17.6l4.2 4.7 4.2-4.7c4.2-4.7 8.6-9.1 13.3-13.1c1.8-1.5 3.6-3 5.4-4.5z" />
  </svg>
)

const IconImage = ({ className = "w-5 h-5" }: { className?: string; strokeWidth?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="currentColor" className={className}>
    <path d="M64 64C46.3 64 32 78.3 32 96V329.4l67.7-67.7c15.6-15.6 40.9-15.6 56.6 0L224 329.4 355.7 197.7c15.6-15.6 40.9-15.6 56.6 0L480 265.4V96c0-17.7-14.3-32-32-32H64zM32 374.6V416c0 17.7 14.3 32 32 32h41.4l96-96-67.7-67.7c-3.1-3.1-8.2-3.1-11.3 0L32 374.6zM389.7 220.3c-3.1-3.1-8.2-3.1-11.3 0L150.6 448H448c17.7 0 32-14.3 32-32V310.6l-90.3-90.3zM0 96C0 60.7 28.7 32 64 32H448c35.3 0 64 28.7 64 64V416c0 35.3-28.7 64-64 64H64c-35.3 0-64-28.7-64-64V96zm160 48a16 16 0 1 0 -32 0 16 16 0 1 0 32 0zm-64 0a48 48 0 1 1 96 0 48 48 0 1 1 -96 0z" />
  </svg>
)

const IconClapperboard = ({ className = "w-5 h-5", strokeWidth = 1.5 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 512" fill="currentColor" className={className}>
    <path d="M576 182.9l0 256c0 20.2-16.3 36.6-36.6 36.6l-438.9 0c-20.2 0-36.6-16.3-36.6-36.6l0-256 512 0zm0-36.6l-111.3 0 99.8-99.8c7.1 6.6 11.5 16.1 11.5 26.6l0 73.1zm-285 0l109.7-109.7 122.1 0-109.7 109.7-122.1 0zm-51.8 0l-121.9 0 109.7-109.7 122.1 0-109.7 109.7-.1 0zM100.5 36.6l74.7 0-109.7 109.7-1.6 0 0-73.1c0-20.2 16.3-36.6 36.6-36.6zm512 109.7l0-73.1C612.6 32.8 579.8 0 539.4 0L100.5 0C60.2 0 27.4 32.8 27.4 73.1l0 73.1 0 18.3 0 18.3 0 256c0 40.3 32.8 73.1 73.1 73.1l438.9 0c40.3 0 73.1-32.8 73.1-73.1l0-256 0-18.3 0-18.3zM274.4 221.9c-5.6-3.3-12.7-3.3-18.4-.1s-9.3 9.3-9.3 15.9l0 182.9c0 6.5 3.5 12.6 9.3 15.9s12.7 3.2 18.4-.1l155.4-91.4c5.6-3.3 9-9.3 9-15.8s-3.4-12.5-9-15.8L274.4 221.9zM384.4 329.1l-101 59.4 0-118.9 101 59.4z" />
  </svg>
)

const IconInstagram = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" fill="currentColor" className={className}>
    <path d="M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z" />
  </svg>
)

const IconMoreVertical = ({ className = "w-5 h-5" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    className={className}
    strokeWidth="2"
  >
    <circle cx="12" cy="5" r="1" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="12" cy="19" r="1" />
  </svg>
)

const IconSmartphone = ({ className = "w-5 h-5", strokeWidth = 2 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 308 512" fill="currentColor" className={className}>
    <path d="M62.8 96.3c-12.6 0-22.7 10.1-22.7 22.7l0 272.3c0 12.6 10.1 22.7 22.7 22.7l181.5 0c12.6 0 22.7-10.1 22.7-22.7l0-272.3c0-12.6-10.1-22.7-22.7-22.7l-181.5 0zM17.4 119c0-25 20.4-45.4 45.4-45.4l181.5 0c25 0 45.4 20.4 45.4 45.4l0 272.3c0 25-20.4 45.4-45.4 45.4l-181.5 0c-25 0-45.4-20.4-45.4-45.4l0-272.3zM258.3 10.6c0-5.9-4.7-10.6-10.5-10.6L59.3 0C53.6 0 48.9 4.8 48.9 10.6s4.7 10.6 10.5 10.6l188.5 0c5.8 0 10.5-4.8 10.5-10.6zm0 490.7c0-5.8-4.7-10.6-10.5-10.6l-188.5 0c-5.8 0-10.5 4.8-10.5 10.6S53.6 512 59.3 512l188.5 0c5.8 0 10.5-4.8 10.5-10.6z" />
  </svg>
)

const IconGlobe = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 496 512" fill="currentColor" className={className}>
    <path d="M248 8C111 8 0 119 0 256s111 248 248 248 248-111 248-248S385 8 248 8zm193.2 152h-82.5c-9-44.4-24.1-82.2-43.2-109.1 55 18.2 100.2 57.9 125.7 109.1zM336 256c0 22.9-1.6 44.2-4.3 64H164.3c-2.7-19.8-4.3-41.1-4.3-64s1.6-44.2 4.3-64h167.4c2.7 19.8 4.3 41.1 4.3 64zM248 40c26.9 0 61.4 44.1 78.1 120H169.9C186.6 84.1 221.1 40 248 40zm-67.5 10.9c-19 26.8-34.2 64.6-43.2 109.1H54.8c25.5-51.2 70.7-90.9 125.7-109.1zM32 256c0-22.3 3.4-43.8 9.7-64h90.5c-2.6 20.5-4.2 41.8-4.2 64s1.5 43.5 4.2 64H41.7c-6.3-20.2-9.7-41.7-9.7-64zm22.8 96h82.5c9 44.4 24.1 82.2 43.2 109.1-55-18.2-100.2-57.9-125.7-109.1zM248 472c-26.9 0-61.4-44.1-78.1-120h156.2c-16.7 75.9-51.2 120-78.1 120zm67.5-10.9c19-26.8 34.2-64.6 43.2-109.1h82.5c-25.5 51.2-70.7 90.9-125.7 109.1zM363.8 320c2.6-20.5 4.2-41.8 4.2-64s-1.5-43.5-4.2-64h90.5c6.3 20.2 9.7 41.7 9.7 64s-3.4 43.8-9.7 64h-90.5z" />
  </svg>
)

const IconChevronUp = ({ className = "w-5 h-5", style }: { className?: string; style?: React.CSSProperties }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    className={className}
    style={style}
    strokeWidth="2"
  >
    <polyline points="18 15 12 9 6 15" />
  </svg>
)

const VerifiedBadge = ({ className = "w-5 h-5", color = "#f97316" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 512 512"
    fill={color}
    aria-hidden="true"
    className={className}
  >
    <path d="M190.6 71.4C203 47.9 227.7 32 256 32s53 15.9 65.4 39.4c3.6 6.8 11.5 10.1 18.8 7.8c25.4-7.8 54.1-1.6 74.1 18.4s26.2 48.7 18.4 74.1c-2.3 7.3 1 15.2 7.8 18.8C464.1 203 480 227.7 480 256s-15.9 53-39.4 65.4c-6.8 3.6-10.1 11.5-7.8 18.8c7.8 25.4 1.6 54.1-18.4 74.1s-48.7 26.2-74.1 18.4c-7.3-2.3-15.2 1-18.8 7.8C309 464.1 284.3 480 256 480s-53-15.9-65.4-39.4c-3.6-6.8-11.5-10.1-18.8-7.8c-25.4 7.8-54.1 1.6-74.1-18.4s-26.2-48.7-18.4-74.1c2.3-7.3-1-15.2-7.8-18.8C47.9 309 32 284.3 32 256s15.9-53 39.4-65.4c6.8-3.6 10.1-11.5 7.8-18.8c-7.8-25.4-1.6-54.1 18.4-74.1s48.7-26.2 74.1-18.4c7.3 2.3 15.2-1 18.8-7.8zM256 0c-36.1 0-68 18.1-87.1 45.6c-33-6-68.3 3.8-93.9 29.4s-35.3 60.9-29.4 93.9C18.1 188 0 219.9 0 256s18.1 68 45.6 87.1c-6 33 3.8 68.3 29.4 93.9s60.9 35.3 93.9 29.4C188 493.9 219.9 512 256 512s68-18.1 87.1-45.6c33 6 68.3-3.8 93.9-29.4s35.3-60.9 29.4-93.9C493.9 324 512 292.1 512 256s-18.1-68-45.6-87.1c6-33-3.8-68.3-29.4-93.9s-60.9-35.3-93.9-29.4C324 18.1 292.1 0 256 0zM363.3 203.3c6.2-6.2 6.2-16.4 0-22.6s-16.4-6.2-22.6 0L224 297.4l-52.7-52.7c-6.2-6.2-16.4-6.2-22.6 0s-6.2 16.4 0 22.6l64 64c6.2 6.2 16.4 6.2 22.6 0l128-128z" />
  </svg>
)

export function PrivacyPage({
  data,
  exitRedirectUrl,
  callUpsellImage,
  checkoutModelName,
}: {
  data: Partial<PrivacyPageData>
  /** Quando definido, ao tentar sair (ou após 1 min na tela) redireciona para esta URL (funil de desconto). */
  exitRedirectUrl?: string
  callUpsellImage?: string
  /** Nome exibido no checkout e enviado à descrição do PIX. */
  checkoutModelName?: string
}) {
  const colors = data.colors || {
    background: "#f9f6f2",
    text: "#1a202c",
    subtext: "#4a5568",
    accent: "#f97316",
    cardBg: "#ffffff",
  }

  const username = data.username || "SeuNome"
  const handle = data.handle || "@seunome"
  const bio =
    data.bio ||
    "Adicione aqui a bio da modelo no painel administrativo."
  const avatar = data.avatar || ""
  const coverImage = data.coverImage || ""
  const isVerified = data.isVerified !== false
  const stats = data.stats || { photos: 0, videos: 0, locked: 0, likes: "0" }
  const socialLinks = data.socialLinks || { instagram: "#", twitter: "#", tiktok: "#" }
  const subscriptions = data.subscriptions || [
    { id: "1", name: "1 mês", price: "R$ 0,00" },
    { id: "2", name: "3 meses", price: "R$ 0,00" },
    { id: "3", name: "6 meses", price: "R$ 0,00" },
  ]
  // Plano principal (destaque) e os demais. Sem duplicar: o principal sai da lista de promoções.
  const promoEnabled = data.promoEnabled !== false
  const principalPlan = subscriptions.find((p) => p.id === data.principalId) || subscriptions[0]
  const otherPlans = subscriptions.filter((p) => p.id !== principalPlan?.id)
  const postsCount = data.postsCount || 0
  const mediasCount = data.mediasCount || 0
  const gridSize = data.gridSize || 18
  // Só as mídias com imagem entram no grid público, alinhadas à esquerda na ordem dos blocos.
  const filledMedias = (data.medias || []).filter((m) => m.url).map((m) => ({ ...m, type: m.type ?? "image" }))

  const posts: PrivacyPost[] = data.posts || [
    {
      id: "p1",
      type: "image",
      url: "",
      blur: true,
      imagesCount: stats.photos,
      videosCount: stats.videos,
      likes: stats.likes,
    },
  ]
  const galleryPosts = filledMedias.length ? filledMedias : posts

  const [promosOpen, setPromosOpen] = useState(true)
  const [bioExpanded, setBioExpanded] = useState(false)
  const [activeTab, setActiveTab] = useState<"posts" | "medias">("posts")
  const [langOpen, setLangOpen] = useState(false)
  const plansRef = useRef<HTMLDivElement>(null)

  // Dados do checkout (PIX).
  const orderBumps = data.orderBumps ?? []
  const checkoutCopy = data.checkout ?? {
    title: "Adquirir plano",
    subtitle: "Pagamento anônimo e acesso privado. Nenhum dado pessoal é necessário.",
    mode: "direto" as const,
    deliverableEnabled: false,
    deliverableTitle: "Seu acesso está liberado!",
    deliverableDescription: "",
    deliverableButtonText: "Acessar conteúdo",
    deliverableButtonUrl: "",
  }
  const privacyCheckoutMode = "completo" as const
  const privacyCheckoutSubtitle = "Pagamento anônimo e acesso privado. Nenhum dado pessoal é necessário."
  const [checkoutPlan, setCheckoutPlan] = useState<{ id: string; name: string; price: string } | null>(null)
  const [offerPlan, setOfferPlan] = useState<{ id: string; name: string; price: string } | null>(null)

  // Funil de desconto: se a pessoa tentar sair sem gerar PIX, redireciona para a oferta.
  // Desligado enquanto o checkout está aberto, para não interromper o pagamento.
  // Downsell desabilitado somente nesta página; o redirect permanece configurado para reativação futura.
  useExitRedirect(exitRedirectUrl, true)

  // O primeiro clique mostra uma oferta convidativa; o PIX só é criado após confirmar.
  const handlePlanClick = (plan?: { id: string; name: string; price: string }) => {
    if (plan) {
      setOfferPlan(plan)
      return
    }
    // Sem plano (ex: "Ver completo") -> abre a oferta do plano principal, ou rola até as assinaturas.
    if (principalPlan) {
      setOfferPlan(principalPlan)
      return
    }
    plansRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  // Clicar numa rede social: com link preenchido => abre o link; sem link ("#") => arrasta a página para o início.
  const handleScrollTop = () => {
  window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleSocialClick = (link?: string) => {
  if (link && link !== "#") {
  window.open(link, "_blank", "noopener,noreferrer")
  } else {
  handleScrollTop()
  }
  }

  const displayHandle = handle.startsWith("@") ? handle : `@${handle}`
  const bioIsLong = bio.length > 110
  const buttonGradient = "linear-gradient(90deg, #f3924c 0%, #f7b389 55%, #f6d2cb 100%)"

  return (
    <div className="min-h-screen font-sans" style={{ backgroundColor: colors.background }}>
      <div className="max-w-md mx-auto pb-10" style={{ backgroundColor: colors.background }}>
        {/* Header */}
        <header className="flex items-center justify-between px-4 py-6" style={{ backgroundColor: colors.background }}>
          <div className="w-[22px]" />
          <span className="text-sm font-semibold tracking-tight text-foreground" aria-label="Plataforma Digital">
            Plataforma Digital
          </span>
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              aria-label="Selecionar idioma"
              className="cursor-pointer"
            >
              <IconGlobe className="w-[22px] h-[22px] text-[#676767]" />
            </button>
            {langOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setLangOpen(false)} />
                <div className="absolute right-0 mt-2 z-20 w-40 rounded-sm border border-gray-300 bg-white">
                  {["English", "Portuguese", "Spanish"].map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setLangOpen(false)}
                      className="block w-full px-4 py-2 text-left text-[15px] text-[#475569]"
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </header>

        <div className="px-4 flex flex-col gap-4">
          {/* Profile Card */}
          <div className="rounded-3xl overflow-hidden border border-gray-200" style={{ backgroundColor: colors.cardBg }}>
            {/* Cover */}
            <div className="relative">
              {coverImage ? (
                <div className="w-full h-20 bg-cover bg-center" style={{ backgroundImage: `url(${coverImage})` }} />
              ) : (
                <div className="w-full h-20" style={{ backgroundColor: `${colors.accent}20` }} />
              )}
            </div>

            {/* Avatar + inline stats */}
            <div className="px-4 relative flex items-center min-h-[2.75rem]">
              <div className="absolute -top-10 left-4 z-10">
                {avatar ? (
                  <img
                    src={avatar || "/placeholder.svg"}
                    alt={username}
                    className="w-20 h-20 rounded-full border-4 object-cover bg-white"
                    style={{ borderColor: colors.cardBg }}
                  />
                ) : (
                  <div
                    className="w-20 h-20 rounded-full border-4 flex items-center justify-center text-2xl font-bold"
                    style={{ backgroundColor: colors.background, borderColor: colors.cardBg, color: colors.subtext }}
                  >
                    {username.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div
                className="w-full flex items-center justify-end gap-4 pt-2 text-sm"
                style={{ color: colors.subtext }}
              >
                <div className="flex items-center gap-1 shrink-0">
                  <IconImage className="w-4 h-4" />
                  <span className="font-medium">{stats.photos}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <IconClapperboard className="w-4 h-4" />
                  <span className="font-medium">{stats.videos}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <IconLock className="w-4 h-4" />
                  <span className="font-medium">{stats.locked}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <IconHeart className="w-4 h-4" />
                  <span className="font-medium">{stats.likes}</span>
                </div>
              </div>
            </div>

            {/* Profile info */}
            <div className="px-4 pt-1 pb-4">
              <div className="flex items-center gap-1 mb-0.5">
                <h1 className="text-xl font-bold" style={{ color: colors.text }}>
                  {username}
                </h1>
                {isVerified && <VerifiedBadge className="w-5 h-5 ml-1" color={colors.accent} />}
              </div>
              <p className="text-[15px] mb-2" style={{ color: colors.subtext }}>
                {displayHandle}
              </p>

              {bio && (
                <p
                  className={`text-[15px] leading-snug mb-1 whitespace-pre-line ${
                    bioExpanded ? "" : "line-clamp-2"
                  }`}
                  style={{ color: colors.text }}
                >
                  {bio}
                </p>
              )}
              {bioIsLong && (
                <button
                  onClick={() => setBioExpanded((v) => !v)}
                  className="text-[15px] font-medium"
                  style={{ color: colors.accent }}
                >
                  {bioExpanded ? "Ler menos" : "Ler mais"}
                </button>
              )}

              {/* Social Icons */}
              {(socialLinks.instagram || socialLinks.twitter || socialLinks.tiktok) && (
                <div className="flex items-center gap-3 mt-4">
                  {socialLinks.instagram &&
                    (socialLinks.instagram === "disabled" ? (
                      <span
                        aria-label="Instagram"
                        className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center text-gray-700"
                        style={{ backgroundColor: "#f9f6f2" }}
                      >
                        <IconInstagram className="w-5 h-5" />
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSocialClick(socialLinks.instagram)}
                        aria-label="Instagram"
                        className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center text-gray-700"
                        style={{ backgroundColor: "#f9f6f2" }}
                      >
                        <IconInstagram className="w-5 h-5" />
                      </button>
                    ))}
                  {socialLinks.twitter &&
                    (socialLinks.twitter === "disabled" ? (
                      <span
                        aria-label="X"
                        className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center text-gray-700"
                        style={{ backgroundColor: "#f9f6f2" }}
                      >
                        <svg className="w-4 h-4" viewBox="0 0 512 512" fill="currentColor">
                          <path d="M403.2 24L481.7 24 310.2 220 512 486.8 354 486.8 230.2 325.1 88.7 486.8 10 486.8 193.5 277.1 0 24 162 24 273.8 171.9 403.2 24zM375.6 439.9l43.5 0-280.8-371.4-46.7 0 284 371.4z" />
                        </svg>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSocialClick(socialLinks.twitter)}
                        aria-label="X"
                        className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center text-gray-700"
                        style={{ backgroundColor: "#f9f6f2" }}
                      >
                        <svg className="w-4 h-4" viewBox="0 0 512 512" fill="currentColor">
                          <path d="M403.2 24L481.7 24 310.2 220 512 486.8 354 486.8 230.2 325.1 88.7 486.8 10 486.8 193.5 277.1 0 24 162 24 273.8 171.9 403.2 24zM375.6 439.9l43.5 0-280.8-371.4-46.7 0 284 371.4z" />
                        </svg>
                      </button>
                    ))}
                  {socialLinks.tiktok &&
                    (socialLinks.tiktok === "disabled" ? (
                      <span
                        aria-label="TikTok"
                        className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center text-gray-700"
                        style={{ backgroundColor: "#f9f6f2" }}
                      >
                        <svg className="w-[18px] h-[18px]" viewBox="0 0 448 512" fill="currentColor">
                          <path d="M448,209.91a210.06,210.06,0,0,1-122.77-39.25V349.38A162.55,162.55,0,1,1,185,188.31V278.2a74.62,74.62,0,1,0,52.23,71.18V0l88,0a121.18,121.18,0,0,0,1.86,22.17h0A122.18,122.18,0,0,0,381,102.39a121.43,121.43,0,0,0,67,20.14Z" />
                        </svg>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSocialClick(socialLinks.tiktok)}
                        aria-label="TikTok"
                        className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center text-gray-700"
                        style={{ backgroundColor: "#f9f6f2" }}
                      >
                        <svg className="w-[18px] h-[18px]" viewBox="0 0 448 512" fill="currentColor">
                          <path d="M448,209.91a210.06,210.06,0,0,1-122.77-39.25V349.38A162.55,162.55,0,1,1,185,188.31V278.2a74.62,74.62,0,1,0,52.23,71.18V0l88,0a121.18,121.18,0,0,0,1.86,22.17h0A122.18,122.18,0,0,0,381,102.39a121.43,121.43,0,0,0,67,20.14Z" />
                        </svg>
                      </button>
                    ))}
                </div>
              )}

              {/* Assinaturas */}
              <div ref={plansRef} className="mt-6 scroll-mt-4">
                <h2 className="text-[17px] font-bold mb-3" style={{ color: colors.text }}>
                  Assinaturas
                </h2>
                {principalPlan && (
                  <div className="relative">
                    {principalPlan.badge && principalPlan.badge.trim() && (
                      <span className="absolute -top-2 left-3 z-10 rounded-full bg-[#16a34a] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
                        {principalPlan.badge}
                      </span>
                    )}
                      <button
                        onClick={() => handlePlanClick(principalPlan)}
                        aria-label={`Adquirir plano ${principalPlan.name} por ${principalPlan.price}`}
                        className="w-full py-3 px-6 rounded-full flex items-center justify-between transition-transform active:scale-[0.98]"
                        style={{ background: buttonGradient, color: "#1a1a1a" }}
                      >
                        <span className="text-[17px] font-semibold">1 mês</span>
                        <span className="text-[17px] font-semibold">{principalPlan.price}</span>
                      </button>
                  </div>
                )}

                {otherPlans.length > 0 &&
                  (promoEnabled ? (
                    <div className="mt-4">
                      <button
                        onClick={() => setPromosOpen((v) => !v)}
                        className="w-full flex items-center justify-between mb-3"
                      >
                        <h2 className="text-[17px] font-bold" style={{ color: colors.text }}>
                          Promoções
                        </h2>
                        <IconChevronUp
                          className={`w-5 h-5 transition-transform ${promosOpen ? "" : "rotate-180"}`}
                          style={{ color: colors.subtext }}
                        />
                      </button>
                      {promosOpen && (
                        <div className="flex flex-col gap-3">
                          {otherPlans.map((plan) => (
                            <button
                              key={plan.id}
                              onClick={() => handlePlanClick(plan)}
                              className="w-full py-3 px-6 rounded-full flex items-center justify-between transition-transform active:scale-[0.98]"
                              style={{ background: buttonGradient, color: "#1a1a1a" }}
                            >
                              <span className="text-[17px] font-medium">{plan.name}</span>
                              <span className="text-[17px] font-semibold">{plan.price}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    // Promoções desativadas: botões soltos (flutuando) abaixo do principal, sem título.
                    <div className="mt-3 flex flex-col gap-3">
                      {otherPlans.map((plan) => (
                        <button
                          key={plan.id}
                          onClick={() => handlePlanClick(plan)}
                          className="w-full py-3 px-6 rounded-full flex items-center justify-between transition-transform active:scale-[0.98]"
                          style={{ background: buttonGradient, color: "#1a1a1a" }}
                        >
                          <span className="text-[17px] font-medium">{plan.name}</span>
                          <span className="text-[17px] font-semibold">{plan.price}</span>
                        </button>
                      ))}
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Status bar (tabs) */}
          <div className="rounded-2xl border border-gray-200 bg-white flex overflow-hidden"
            aria-label="Postagens">
            <button
              type="button"
              onClick={() => setActiveTab("posts")}
              className="flex-1 flex justify-center py-3 border-b-[3px] transition-colors"
              style={{ borderColor: activeTab === "posts" ? colors.accent : "transparent" }}
            >
              <div
                className="flex items-center gap-2"
                style={{ color: activeTab === "posts" ? colors.accent : "#374151" }}
              >
                <IconSmartphone className="w-[18px] h-[18px]" strokeWidth={2} />
                <span className="font-medium text-[17px]">{postsCount} Postagens</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("medias")}
              className="flex-1 flex justify-center py-3 border-b-[3px] transition-colors"
              style={{ borderColor: activeTab === "medias" ? colors.accent : "transparent" }}
            >
              <div
                className="flex items-center gap-2"
                style={{ color: activeTab === "medias" ? colors.accent : "#374151" }}
              >
                <IconImage className="w-[18px] h-[18px]" />
                <span className="font-medium text-[17px]">{mediasCount} Mídias</span>
              </div>
            </button>

          </div>

          {/* Media grid */}
          {activeTab === "medias" && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-3 gap-1.5">
                {(filledMedias.length > 0
                  ? filledMedias
                  : Array.from({ length: gridSize }).map((_, i) => ({ id: `ph${i}`, url: "", blur: true }))
                ).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handlePlanClick()}
                    className="relative aspect-square bg-[#f4efe8] flex items-center justify-center overflow-hidden rounded-xl cursor-pointer"
                  >
  {item.url ? (item as { type?: "image" | "video" }).type === "video" ? (
  <video src={item.url} muted playsInline loop autoPlay className={`absolute inset-0 h-full w-full object-cover ${item.blur ? "blur-md scale-110" : ""}`} />
  ) : (
  <img
    src={item.url || "/placeholder.svg"}
    alt="Mídia da galeria"
    className={`absolute inset-0 h-full w-full object-cover ${item.blur ? "blur-md scale-110" : ""}`}
  />
  ) : null}
                    {(item.blur || !item.url) && (
                      <div className="relative z-10 flex items-center justify-center">
                        <IconLock className="w-7 h-7 text-[#64748b]" strokeWidth={1.5} />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Ver completo (fixo) -> abre o checkout do plano principal */}
              <button
                onClick={() => handlePlanClick()}
                className="w-full py-3 px-6 rounded-full text-[17px] font-semibold transition-transform active:scale-[0.98]"
                style={{ background: buttonGradient, color: "#1a1a1a" }}
              >
                Ver completo
              </button>
            </div>
          )}

          {/* Posts feed */}
          {activeTab === "posts" && (
          <div className="flex flex-col gap-4">
            {posts.map((post) => (
              <div
                key={post.id}
                className="rounded-2xl overflow-hidden"
                style={{ backgroundColor: colors.cardBg }}
              >
                {/* Post header */}
                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {avatar ? (
                      <img src={avatar || "/placeholder.svg"} alt="" className="w-12 h-12 rounded-full object-cover" />
                    ) : (
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center font-bold"
                        style={{ backgroundColor: colors.background, color: colors.subtext }}
                      >
                        {username.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-[15px]" style={{ color: colors.text }}>
                          {username}
                        </span>
                        {isVerified && <VerifiedBadge className="w-4 h-4" color={colors.accent} />}
                      </div>
                      <span className="text-sm text-gray-500">{displayHandle}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePlanClick()}
                    aria-label="Mais opções"
                    className="cursor-pointer"
                  >
                    <IconMoreVertical className="w-6 h-6 text-gray-400" />
                  </button>
                </div>

                {/* Conteúdo do post: 
                    - Com foto + sem blur: só a foto limpa
                    - Com foto + blur: foto de fundo blur + cadeado + estatísticas
                    - Sem foto: cadeado + estatísticas (fundo sólido)
                */}
                {post.url && !post.blur ? (
                  /* Foto sem blur: mostra só a imagem limpa */
                  <div
                    className={`relative w-full overflow-hidden cursor-pointer ${post.type === "video" ? "" : "aspect-square"}`}
                    onClick={() => handlePlanClick()}
                  >
  {post.type === "video" ? (
    <video
      src={post.url}
      controls
      playsInline
      preload="metadata"
      className="block h-auto w-full"
      aria-label="Vídeo da postagem"
      onClick={(event) => event.stopPropagation()}
    />
  ) : (
    <img
      src={post.url || "/placeholder.svg"}
      alt="Mídia da postagem"
      className="h-full w-full object-cover"
    />
  )}
                  </div>
                ) : (
                  /* Com blur ou sem foto: mostra cadeado + estatísticas */
                  <div
                    className="relative w-full aspect-square bg-[#f4efe8] flex flex-col items-center justify-center overflow-hidden cursor-pointer"
                    onClick={() => handlePlanClick()}
                  >
                    {/* Imagem de fundo com blur (se tiver foto) */}
                    {post.url && (
                      <img
                        src={post.url || "/placeholder.svg"}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover blur-md scale-110"
                      />
                    )}
                    {/* Círculo só aparece quando NÃO tem foto */}
                    {!post.url && (
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[85%] aspect-square rounded-full border-[12px] border-white/50" />
                    )}
                    <div className="z-10 flex flex-col items-center gap-6">
                      <IconLock className="w-14 h-14 text-[#64748b]" strokeWidth={1.5} />
                      <div className="flex items-center gap-5 text-[#64748b] text-[15px] font-medium">
                        <div className="flex items-center gap-2">
                          <IconImage className="w-[18px] h-[18px]" strokeWidth={1.5} />
                          <span>{post.imagesCount ?? stats.photos}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <IconClapperboard className="w-[18px] h-[18px]" strokeWidth={1.5} />
                          <span>{post.videosCount ?? stats.videos}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <IconHeart className="w-[18px] h-[18px]" strokeWidth={1.5} />
                          <span>{post.likes ?? stats.likes}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Post footer actions */}
                <div
                  className="p-4 flex items-center justify-between text-[#64748b] cursor-pointer"
                  onClick={() => handlePlanClick()}
                >
                  <div className="flex items-center gap-5">
                    <svg
                      viewBox="0 0 512 512"
                      className="w-[22px] h-[22px] cursor-pointer hover:text-gray-800 transition-colors"
                    >
                      <path
                        fill="currentColor"
                        d="M244 130.6l-12-13.5-4.2-4.7c-26-29.2-65.3-42.8-103.8-35.8c-53.3 9.7-92 56.1-92 110.3v3.5c0 32.3 13.4 63.1 37.1 85.1L253 446.8c.8 .7 1.9 1.2 3 1.2s2.2-.4 3-1.2L443 275.5c23.6-22 37-52.8 37-85.1v-3.5c0-54.2-38.7-100.6-92-110.3c-38.5-7-77.8 6.6-103.8 35.8l-4.2 4.7-12 13.5c-3 3.4-7.4 5.4-12 5.4s-8.9-2-12-5.4zm34.9-57.1C311 48.4 352.7 37.7 393.7 45.1C462.2 57.6 512 117.3 512 186.9v3.5c0 36-13.1 70.6-36.6 97.5c-3.4 3.8-6.9 7.5-10.7 11l-184 171.3c-.8 .8-1.7 1.5-2.6 2.2c-6.3 4.9-14.1 7.5-22.1 7.5c-9.2 0-18-3.5-24.8-9.7L47.2 299c-3.8-3.5-7.3-7.2-10.7-11C13.1 261 0 226.4 0 190.4v-3.5C0 117.3 49.8 57.6 118.3 45.1c40.9-7.4 82.6 3.2 114.7 28.4c6.7 5.3 13 11.1 18.7 17.6l4.2 4.7 4.2-4.7c4.2-4.7 8.6-9.1 13.3-13.1c1.8-1.5 3.6-3 5.4-4.5z"
                      />
                    </svg>
                    <svg
                      viewBox="0 0 486 512"
                      className="w-[21px] h-[21px] cursor-pointer hover:text-gray-800 transition-colors"
                    >
                      <path
                        fill="currentColor"
                        d="M442.4 256c0-110.1-89.3-199.4-199.4-199.4S43.6 145.9 43.6 256c0 42.2 13.1 81.2 35.4 113.4c4.9 7.1 6.5 16.2 3.9 24.7l-1.4 3.6L54.7 455.4H243c110.1 0 199.4-89.3 199.4-199.4zm32.3 0C474.7 384 371 487.7 243 487.7H48.1c-21.2 0-34.5-22.4-25-40.9H23l28.2-60.8C26 349 11.3 304.2 11.3 256C11.3 128 115 24.3 243 24.3S474.7 128 474.7 256z"
                      />
                    </svg>
                    <svg
                      viewBox="0 0 512 512"
                      className="w-[22px] h-[22px] cursor-pointer hover:text-gray-800 transition-colors"
                    >
                      <path
                        fill="currentColor"
                        d="M480 256A224 224 0 1 0 32 256a224 224 0 1 0 448 0zM0 256a256 256 0 1 1 512 0A256 256 0 1 1 0 256zM272 120v23c13.5 1 26.6 4.6 39.6 8.3c1.5 .4 3.1 .9 4.6 1.3c8.5 2.4 13.5 11.2 11.2 19.7s-11.2 13.5-19.7 11.2c-2.4-.7-4.8-1.4-7.2-2.1c-7.5-2.2-15.2-4.4-22.9-5.5c-19.1-2.8-36.6-.4-49.3 5.1c-12.9 5.6-18.6 13.1-19.8 19.5c-1.8 9.8 2.1 16.5 10.2 21.7c10.6 6.8 26.5 11.3 45.8 16.8l.3 .1c17.7 5 38.9 11.1 54.3 21.7c19 13 27.8 33.8 23.6 56.5c-4 21.6-18.9 36-37.8 43.6c-9.9 4-21.1 6.3-33.1 6.9l0 24.2c0 8.8-7.2 16-16 16s-16-7.2-16-16l0-25.9c-8.1-1.3-21.8-5.2-32.4-8.4c-6.9-2.1-13.8-4.3-20.7-6.5c-8.4-2.8-12.9-11.8-10.2-20.2s11.8-12.9 20.2-10.2c6.6 2.2 13.2 4.3 19.9 6.3c11.2 3.4 22.7 6.6 28.1 7.4c19.8 2.9 36.5 1.3 48-3.4c11.2-4.5 16.8-11.3 18.3-19.7c1.9-10.5-1.5-18.4-10.2-24.4c-12-8.2-26.8-12.3-40.9-16.2c-2.3-.6-4.7-1.3-6.9-1.9c-17.1-4.8-37-10.5-51.7-19.9c-8.1-5.2-15.7-12.1-20.5-21.7c-4.9-9.8-6.2-20.8-4-32.8c3.8-20.7 20-35.1 38.6-43.1c7.4-3.2 15.6-5.6 24.3-7.1V120c0-8.8 7.2-16 16-16s16 7.2 16 16z"
                      />
                    </svg>
                  </div>
                  <svg
                    viewBox="0 0 405 512"
                    className="w-[18px] h-[22px] cursor-pointer hover:text-gray-800 transition-colors"
                  >
                    <path
                      fill="currentColor"
                      d="M341.5 0H89.2C54.5 0 26.2 28.7 26.2 64V495.1c0 5.8 3.1 11.2 8.2 14c5.1 2.8 11.2 2.6 16-.5l165-106.5 165 106.5c2.6 2.6 5.5 3.4 8.5 3.4c2.6 0 5.2-.7 7.6-2c5-2.8 8.2-8.2 8.2-14.9V64c0-35.3-28.3-64-63.1-64zm31.5 466.9L223.9 370.5c-3.4-1.7-5.5-2.5-8.5-2.5s-5.9 .8-8.5 2.5L57.7 466.9V64c0-17.6 14.1-32 31.5-32H341.5c17.4 0 31.5 14.4 31.5 32V466.9z"
                    />
                  </svg>
                </div>

                {/* Legenda curta (estilo Instagram) */}
                {post.caption && (
                  <p className="px-4 pb-4 -mt-1 text-[14px] leading-snug" style={{ color: colors.text }}>
                    <span className="font-semibold">{displayHandle}</span>{" "}
                    <span style={{ color: colors.subtext }}>{post.caption}</span>
                  </p>
                )}
              </div>
            ))}
          </div>
          )}
        </div>
      </div>

      {offerPlan && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/45 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="offer-title">
          <button
            type="button"
            aria-label="Fechar oferta"
            className="absolute inset-0 cursor-default"
            onClick={() => setOfferPlan(null)}
          />
          <div className="relative z-10 w-full max-w-[330px] overflow-hidden rounded-[20px] bg-white text-center shadow-[0_20px_60px_rgba(28,22,18,0.28)]">
            <div className="h-2 w-full bg-[#f47d32]" />
            <button
              type="button"
              aria-label="Fechar oferta"
              onClick={() => setOfferPlan(null)}
              className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#fff7f1] text-xl leading-none text-[#7b6d64] transition hover:bg-[#ffe9d8]"
            >
              ×
            </button>
            <div className="px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
              <h2 id="offer-title" className="text-left text-lg font-extrabold text-[#25211f]">O que você recebe</h2>
              <div className="mt-3 rounded-[16px] border border-[#f3e4d8] bg-[#fffaf6] p-3 text-left">
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm font-medium text-[#433a35]"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f47d32] text-xs font-bold text-white">✓</span>Vídeos e fotos exclusivos, sem censura</div>
                  <div className="flex items-center gap-3 text-sm font-medium text-[#433a35]"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f47d32] text-xs font-bold text-white">✓</span>Cenas íntimas, fetiches e momentos especiais</div>
                  <div className="flex items-center gap-3 text-sm font-medium text-[#433a35]"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f47d32] text-xs font-bold text-white">✓</span>Entrega discreta pelo Privacy ou Telegram</div>
                </div>
              </div>
              <div className="mt-3 flex items-end justify-between rounded-[18px] border border-[#eee4dc] bg-[#f8f3ef] px-5 py-4 text-left">
                <div><p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#9a8d84]">Plano selecionado</p><p className="mt-1 text-lg font-bold text-[#25211f]">{offerPlan.name}</p></div>
                <div className="text-right"><p className="text-xs text-[#9a8d84]">A partir de</p><p className="text-2xl font-extrabold tracking-[-0.03em] text-[#25211f]">{offerPlan.price}</p></div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCheckoutPlan(offerPlan)
                  setOfferPlan(null)
                }}
                className="mt-3 w-full rounded-xl bg-[#f47d32] py-3 text-[15px] font-extrabold text-white shadow-[0_10px_22px_rgba(244,125,50,0.28)] transition hover:bg-[#df681f] active:scale-[0.98]"
              >
                Quero ver tudo
              </button>
              <button type="button" onClick={() => setOfferPlan(null)} className="mt-3 text-sm font-medium text-[#756b65] underline underline-offset-2">Agora não</button>
            </div>
          </div>
        </div>
      )}

      {checkoutPlan && (
        <CheckoutModal
          plan={checkoutPlan}
          modelId={data.modelId}
  forceGateway={data.forceGateway}
  startWithCallUpsell
  callUpsellImage={callUpsellImage}
modelName={checkoutModelName || username}
      orderBumps={orderBumps}
          title={checkoutCopy.title || "Adquirir plano"}
          subtitle={privacyCheckoutSubtitle}
          checkoutConfig={{
            title: checkoutCopy.title || "Adquirir plano",
            subtitle: privacyCheckoutSubtitle,
            mode: privacyCheckoutMode,
                queueEnabled: checkoutCopy.queueEnabled ?? false,
                queueHours: checkoutCopy.queueHours ?? 3,
                queueReason: checkoutCopy.queueReason ?? "",
                priorityEnabled: checkoutCopy.priorityEnabled ?? false,
            priorityPrice: checkoutCopy.priorityPrice ?? "R$ 9,90",
            priorityText: checkoutCopy.priorityText ?? "Receber agora",
            callUpsellEnabled: checkoutCopy.callUpsellEnabled ?? true,
            callUpsellPrice: checkoutCopy.callUpsellPrice ?? "R$ 15,90",
            callUpsellTitle: checkoutCopy.callUpsellTitle ?? "Quer uma chamada de vídeo comigo?",
            callUpsellDescription:
              checkoutCopy.callUpsellDescription ??
              "Adicione uma chamada de vídeo de 10 minutos só nós dois. Vaga limitada!",
            deliverableEnabled: checkoutCopy.deliverableEnabled ?? false,
            deliverableTitle: checkoutCopy.deliverableTitle ?? "Seu acesso está liberado!",
            deliverableDescription: checkoutCopy.deliverableDescription ?? "",
            deliverableButtonText: checkoutCopy.deliverableButtonText ?? "Acessar conteúdo",
            deliverableButtonUrl: checkoutCopy.deliverableButtonUrl ?? "",
          }}
          colors={colors}
          onClose={() => setCheckoutPlan(null)}
        />
      )}
    </div>
  )
}
