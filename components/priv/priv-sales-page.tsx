"use client"

import useSWR from "swr"
import { useEffect, useMemo, useRef, useState } from "react"
import { MediaView } from "@/components/page/media-view"
import { ExitChat } from "@/components/members/exit-chat"
import { ExitInvite } from "@/components/members/exit-invite"
import type { ExitChatConfig } from "@/lib/members/types"
import { chineseTranslation, currencyConfig, hindiTranslation, localizedUi, resolvePrivLocalization, type DisplayCurrency, type PrivLocale } from "@/lib/priv-localization"
import type { PrivAssets } from "@/lib/admin/templates"
import type { OfferKey, OfferPrice } from "@/lib/admin/types"
import { formatMinor } from "@/lib/pricing/currencies"
import type { OfferId, PricingTable } from "@/lib/pricing/resolve"

const translations = {
  en: {
    vip: "🎁 💎 Total VIP Album ⭐ BEST SELLER ⭐",
    vipDescription: "All albums included 🔥",
    basic: "📸 Basic package 🌸",
    basicDescription: "A few selected photos",
    exclusive: "🎬 Exclusive album 💎",
    exclusiveDescription: "Selected content for you",
    flash: "⚡ FLASH SALE, VALID UNTIL 11:00 PM 🔥 ⏰ ⌛ — LIMITED SPOTS FOR THE FIRST 100 💎",
    vipOffer: "VIP PACKAGE with 60% OFF 💎 🎁 + Bonus",
    firstAlbum: "special ON THE FIRST ALBUM! 📸",
    daily: "New content every day",
    photos: "Photos every day",
    gift: "Send a little gift",
    closeDetails: "Close package details",
    want: "I want this package",
    privateContent: "Private content",
    labels: { subscribeTo: "Get access to", emailLabel: "Email", emailPlaceholder: "you@example.com", emailHelp: "Your access details will be sent to this email.", enterEmail: "Enter a valid email.", continue: "Continue to payment", loading: "Loading…", processing: "Processing…", pay: "Pay securely", securedBy: "Secured by Stripe", checkDetails: "Check your payment details.", paymentFailed: "Payment failed. Please try again.", networkError: "Network error. Please try again.", somethingWrong: "Something went wrong. Please try again.", successTitle: "You’re in!", successBodyPre: "Your access is ready. Check ", successBodyPost: " for the details.", done: "Done", close: "Close" },
  },
  es: {
    vip: "🎁 💎 Álbum VIP total ⭐ MÁS VENDIDO ⭐", vipDescription: "Todos los álbumes incluidos 🔥", basic: "📸 Paquete básico 🌸", basicDescription: "Algunas fotos seleccionadas", exclusive: "🎬 Álbum exclusivo 💎", exclusiveDescription: "Contenido seleccionado para ti", flash: "⚡ OFERTA RELÁMPAGO, VÁLIDA HASTA LAS 23:00 🔥 ⏰ ⌛ — PLAZAS LIMITADAS PARA LOS PRIMEROS 100 💎", vipOffer: "PAQUETE VIP con 60% de DESCUENTO 💎 🎁 + Bono", firstAlbum: "especial EN EL PRIMER ÁLBUM! 📸", daily: "Contenido nuevo todos los días", photos: "Fotos todos los días", gift: "Enviar un regalito", closeDetails: "Cerrar detalles del paquete", want: "Quiero este paquete", privateContent: "Contenido privado", labels: { subscribeTo: "Obtén acceso a", emailLabel: "Correo electrónico", emailPlaceholder: "tu@ejemplo.com", emailHelp: "Los datos de acceso se enviarán a este correo.", enterEmail: "Introduce un correo válido.", continue: "Continuar al pago", loading: "Cargando…", processing: "Procesando…", pay: "Pagar de forma segura", securedBy: "Protegido por Stripe", checkDetails: "Revisa los datos de pago.", paymentFailed: "El pago falló. Inténtalo de nuevo.", networkError: "Error de red. Inténtalo de nuevo.", somethingWrong: "Algo salió mal. Inténtalo de nuevo.", successTitle: "¡Ya estás dentro!", successBodyPre: "Tu acceso está listo. Revisa ", successBodyPost: " para ver los detalles.", done: "Listo", close: "Cerrar" },
  },
  pt: {
    vip: "🎁 💎 Álbum VIP total ⭐ MAIS VENDIDO ⭐", vipDescription: "Todos os álbuns inclusos 🔥", basic: "📸 Pacote básico 🌸", basicDescription: "Poucas fotos selecionadas", exclusive: "🎬 Álbum exclusivo 💎", exclusiveDescription: "Conteúdo selecionado para você", flash: "⚡ PROMOÇÃO RELÂMPAGO, VÁLIDA ATÉ AS 23:00 🔥 ⏰ ⌛ — VAGAS LIMITADAS PARA OS 100 PRIMEIROS 💎", vipOffer: "PACOTE VIP com 60% OFF 💎 🎁 + Bônus", firstAlbum: "especial NO PRIMEIRO ÁLBUM! 📸", daily: "Conteúdo novo todos os dias", photos: "Fotos todos os dias", gift: "Enviar presentinho", closeDetails: "Fechar detalhes do pacote", want: "Quero este pacote", privateContent: "Conteúdo privado", labels: { subscribeTo: "Tenha acesso a", emailLabel: "E-mail", emailPlaceholder: "voce@exemplo.com", emailHelp: "Os dados de acesso serão enviados para este e-mail.", enterEmail: "Digite um e-mail válido.", continue: "Continuar para o pagamento", loading: "Carregando…", processing: "Processando…", pay: "Pagar com segurança", securedBy: "Protegido por Stripe", checkDetails: "Confira os dados do pagamento.", paymentFailed: "O pagamento falhou. Tente novamente.", networkError: "Erro de rede. Tente novamente.", somethingWrong: "Algo deu errado. Tente novamente.", successTitle: "Você conseguiu!", successBodyPre: "Seu acesso está pronto. Confira ", successBodyPost: " para ver os detalhes.", done: "Concluído", close: "Fechar" },
  },
  hi: hindiTranslation,
  zh: chineseTranslation,
} as const

type Locale = PrivLocale

const INTL_LOCALES: Record<PrivLocale, string> = { en: "en-US", es: "es-ES", pt: "pt-BR", hi: "hi-IN", zh: "zh-CN" }

const fixedCurrencies: DisplayCurrency[] = ["USD", "EUR", "GBP"]

const formatPrice = (usd: string, currency: DisplayCurrency, fixed?: OfferPrice) => {
  const baseAmount = Number.parseFloat(usd.replace(/[^0-9.]/g, ""))
  const amount = fixed
    ? currency === "BRL"
      ? fixed.brl
      : fixedCurrencies.includes(currency)
        ? fixed.usd
        : fixed.usd * currencyConfig[currency].rate
    : baseAmount * currencyConfig[currency].rate
  return new Intl.NumberFormat(currencyConfig[currency].locale, { style: "currency", currency, maximumFractionDigits: currency === "CLP" ? 0 : 2 }).format(amount)
}

type Offer = { id: string; key: OfferKey; title: string; description: string; price: string; oldPrice?: string; accent: string; image: string }

const fetcher = (url: string) => fetch(url).then((response) => response.json())

function track(type: "view" | "click" | "checkout", target: string, offer?: string) {
  const body = JSON.stringify({ type, target, offer })
  if (navigator.sendBeacon?.("/api/admin/track", new Blob([body], { type: "application/json" }))) return
  void fetch("/api/admin/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {})
}

type PrivSalesPageProps = {
  slug: string
  assets: PrivAssets
  prices: Record<OfferKey, OfferPrice>
  initialTable?: PricingTable
  exitChat?: ExitChatConfig | null
}

export default function PrivSalesPage({ slug, assets, prices, initialTable, exitChat }: PrivSalesPageProps) {
  const table = initialTable
  const { coverImage, profileImage, vipDownsellImage, basicDownsellVideo } = assets
  const offers: Offer[] = useMemo(() => [
    { id: "priv-vip", key: "vip", title: "", description: "", price: `$${prices.vip.usd}`, oldPrice: prices.vip.oldUsd ? `$${prices.vip.oldUsd}` : undefined, accent: "VIP", image: assets.offerImages.vip },
    { id: "priv-basic", key: "basic", title: "", description: "", price: `$${prices.basic.usd}`, accent: "BASIC", image: assets.offerImages.basic },
    { id: "priv-exclusive", key: "exclusive", title: "", description: "", price: `$${prices.exclusive.usd}`, accent: "EXCLUSIVE", image: assets.offerImages.exclusive },
  ], [assets, prices])

  const { data: geo } = useSWR<{ country?: string }>("/api/geo", fetcher)
  const [locale, setLocale] = useState<Locale>("en")
  const [currency, setCurrency] = useState<DisplayCurrency>("USD")
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "paypal" | null>(null)
   const [showDownsell, setShowDownsell] = useState<"vip" | "basic" | "exclusive" | "exit" | false>(false)

  const t = translations[locale]
  const ui = localizedUi[locale]
  const exitOfferShown = useRef(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)

  useEffect(() => {
    const handleExitIntent = (event: MouseEvent) => {
      if (event.clientY <= 0 && !exitOfferShown.current && !selectedOffer && !showDownsell && !chatOpen && !inviteOpen) {
        exitOfferShown.current = true
        if (exitChat) setInviteOpen(true)
        else setShowDownsell("exit")
      }
    }
    document.addEventListener("mouseout", handleExitIntent)
    return () => document.removeEventListener("mouseout", handleExitIntent)
  }, [selectedOffer, showDownsell, chatOpen, inviteOpen, exitChat])

  const exitBlocked = useRef(false)
  exitBlocked.current = Boolean(selectedOffer) || Boolean(showDownsell) || chatOpen || inviteOpen

  // No celular não existe mouse saindo da janela: o botão voltar do navegador abre o convite para o chat.
  useEffect(() => {
    if (!exitChat) return
    window.history.pushState({ exitGuard: true }, "")
    const handlePop = () => {
      if (exitBlocked.current) {
        window.history.pushState({ exitGuard: true }, "")
        return
      }
      if (exitOfferShown.current) {
        window.history.back()
        return
      }
      exitOfferShown.current = true
      window.history.pushState({ exitGuard: true }, "")
      setInviteOpen(true)
    }
    window.addEventListener("popstate", handlePop)
    return () => window.removeEventListener("popstate", handlePop)
  }, [exitChat])

  const viewTracked = useRef(false)
  useEffect(() => {
    if (viewTracked.current) return
    viewTracked.current = true
    track("view", slug)
  }, [slug])

  useEffect(() => {
    const localization = resolvePrivLocalization(geo?.country, navigator.language)
    setLocale(localization.locale)
    setCurrency(localization.currency)
  }, [geo?.country])

  const intlLocale = INTL_LOCALES[locale]

  const localizedOffers = useMemo(() => offers.map((offer) => {
    const tablePrice = table ? table.offers[offer.id as OfferId] : null
    return {
      ...offer,
      title: offer.id === "priv-vip" ? t.vip : offer.id === "priv-basic" ? t.basic : t.exclusive,
      description: offer.id === "priv-vip" ? t.vipDescription : offer.id === "priv-basic" ? t.basicDescription : t.exclusiveDescription,
      price: table && tablePrice ? formatMinor(tablePrice.minor, table.currency, intlLocale) : formatPrice(offer.price, currency, prices[offer.key]),
      oldPrice: table && tablePrice
        ? tablePrice.oldMinor ? formatMinor(tablePrice.oldMinor, table.currency, intlLocale) : undefined
        : offer.oldPrice ? formatPrice(offer.oldPrice, currency) : undefined,
    }
  }), [offers, prices, t, currency, table, intlLocale])

  const handleOfferClick = (offer: Offer) => {
    track("click", slug, offer.id)
    setSelectedOffer(offer)
    setPaymentMethod(null)
  }

  const startCheckout = async (offerId: string, method: "stripe" | "paypal" = "stripe") => {
    setPaymentMethod(method)
    track("checkout", slug, offerId)
    const gateway = method === "paypal" ? "PayPal" : "Stripe"
    const endpoint = method === "paypal"
      ? "/api/paypal/create-order"
      : table ? "/api/stripe/create-page-checkout" : "/api/stripe/create-priv-checkout"

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId,
          currency: table ? table.currency : currency,
          locale,
          deliveryProduct: slug,
          requestId: crypto.randomUUID(),
        }),
      })
      const result = await response.json()
      if (!response.ok || !result.checkoutUrl) {
        throw new Error(result.error || `Não foi possível iniciar o checkout ${gateway}.`)
      }

      window.location.assign(result.checkoutUrl)
    } catch (error) {
      setPaymentMethod(null)
      window.alert(error instanceof Error ? error.message : `Não foi possível iniciar o checkout ${gateway}.`)
    }
  }

  const openPayment = async () => {
    if (selectedOffer) await startCheckout(selectedOffer.id)
  }

  const openPaypal = async () => {
    if (selectedOffer) await startCheckout(selectedOffer.id, "paypal")
  }

  const closeCheckout = () => {
    setSelectedOffer(null)
    setPaymentMethod(null)
    setShowDownsell(false)
  }

  const dismissCheckout = () => {
    const shouldOfferDownsell = paymentMethod !== null
      ? selectedOffer?.id === "priv-vip" ? "vip" : selectedOffer?.id === "priv-basic" ? "basic" : selectedOffer?.id === "priv-exclusive" ? "exclusive" : false
      : false
    setSelectedOffer(null)
    setPaymentMethod(null)
    setShowDownsell(shouldOfferDownsell)
  }

  const acceptDownsell = () => {
    const discountOfferId = showDownsell === "basic"
      ? "priv-basic-discount"
      : showDownsell === "exclusive"
        ? "priv-exclusive-discount"
        : showDownsell === "exit"
          ? "priv-exit-vip"
          : "priv-vip-discount"
    void startCheckout(discountOfferId)
  }

  const downsellOfferId: OfferId | null =
    showDownsell === "vip" ? "priv-vip-discount"
      : showDownsell === "basic" ? "priv-basic-discount"
        : showDownsell === "exclusive" ? "priv-exclusive-discount"
          : showDownsell === "exit" ? "priv-exit-vip"
            : null
  const downsellTable = table && downsellOfferId ? table.offers[downsellOfferId] : null
  const downsellOld = downsellTable?.oldMinor ?? 0
  const downsellSaving = downsellTable ? Math.max(downsellOld - downsellTable.minor, 0) : 0
  const money = (minor: number) => formatMinor(minor, table?.currency ?? "USD", intlLocale)
  const ds = {
    old: downsellTable ? money(downsellOld) : formatPrice(showDownsell === "basic" ? "$3.60" : "$10.00", currency),
    now: downsellTable ? money(downsellTable.minor) : formatPrice(showDownsell === "basic" ? "$2.99" : showDownsell === "exclusive" ? "$6.00" : showDownsell === "exit" ? "$3.00" : "$5.00", currency),
    save: downsellTable ? money(downsellSaving) : formatPrice(showDownsell === "basic" ? "$0.61" : showDownsell === "exclusive" ? "$4.00" : showDownsell === "exit" ? "$7.00" : "$5.00", currency),
    percent: downsellTable
      ? downsellOld > 0 ? Math.round((downsellSaving / downsellOld) * 100) : 0
      : showDownsell === "exclusive" ? 40 : showDownsell === "exit" ? 70 : 50,
  }

  const chatDeal = (id: OfferId, fallbackOld: string, fallbackNow: string, fallbackPercent: number) => {
    const row = table?.offers[id]
    if (table && row) {
      const old = row.oldMinor ?? 0
      return { old: old > 0 ? money(old) : "", now: money(row.minor), percent: old > 0 ? Math.round(((old - row.minor) / old) * 100) : 0 }
    }
    return { old: formatPrice(fallbackOld, currency), now: formatPrice(fallbackNow, currency), percent: fallbackPercent }
  }
  const chatDeals = {
    exit: chatDeal("priv-exit-vip", "$10.00", "$3.00", 70),
    basic: chatDeal("priv-basic-discount", "$3.60", "$2.99", 17),
  }
  const chatPreviews = [assets.offerImages.vip, assets.offerImages.exclusive, assets.offerImages.basic, profileImage].filter(
    (src, index, all) => Boolean(src) && all.indexOf(src) === index,
  )

  return (
    <main className="min-h-screen bg-[#f3f6fc] px-4 py-7 text-[#07142f]">
      <section className="mx-auto w-full max-w-[720px] overflow-hidden rounded-[28px] bg-white shadow-sm">
        <div className="relative z-10 h-[150px] overflow-visible bg-[#d8dce4]">
          <img src={coverImage} alt="Capa do perfil" width={720} height={150} fetchPriority="high" className="block h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/10" />
          {slug === "page4" ? (
            <div className="absolute bottom-[-38px] left-1/2 z-20 -translate-x-1/2 rounded-full bg-gradient-to-tr from-[#ff7eb6] via-[#ec4899] to-[#ffb3d1] p-[4px] shadow-[0_10px_24px_-10px_rgba(219,39,119,0.7)]">
              <img
                src={profileImage}
                alt="Foto do perfil"
                width={104}
                height={104}
                className="h-[104px] w-[104px] rounded-full border-[5px] border-white object-cover"
              />
            </div>
          ) : (
            <img
              src={profileImage}
              alt="Foto do perfil"
              width={104}
              height={104}
              className="absolute bottom-[-34px] left-1/2 z-20 h-[104px] w-[104px] -translate-x-1/2 rounded-full border-[7px] border-white object-cover shadow-sm"
            />
          )}
        </div>

        <div className="relative z-0 px-5 pb-7 pt-11 text-center font-sans sm:px-10">
          <h1 className="mx-auto max-w-[620px] text-[21px] font-semibold leading-[1.3] tracking-[-0.02em] sm:text-[25px]">
            {t.flash}
          </h1>
          <p className="mt-3 text-[18px] font-semibold leading-tight sm:text-[22px]">{t.vipOffer}</p>
          <p className="mt-2 text-[17px] font-semibold sm:text-[20px]">{t.firstAlbum}</p>
          <p className="mt-4 text-[21px] font-semibold sm:text-[25px]">{t.daily}</p>
          <p className="mt-1 text-base font-normal">{t.photos}</p>

          <div className="mt-7 space-y-5 text-left">
            {localizedOffers.map((offer) => (
              <button
                key={offer.id}
                type="button"
                onClick={() => handleOfferClick(offer)}
                className="group flex min-h-[76px] w-full items-center gap-3 rounded-2xl border border-black/[0.04] bg-white px-3.5 py-2.5 text-left shadow-[0_5px_18px_rgba(0,0,0,0.10)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(0,0,0,0.14)]"
              >
                {offer.image ? (
                  <MediaView
                    src={offer.image}
                    alt={offer.title}
                    width={56}
                    height={56}
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#b29acb] to-[#ecd9ee] text-center text-[10px] font-black uppercase text-white">
                    {offer.accent}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold leading-snug sm:text-base">{offer.title} <span className="font-semibold">{offer.description}</span></p>
                  {offer.oldPrice &&               <p className="mt-0.5 text-[13px] font-semibold leading-snug">{ui.offerFrom} {offer.oldPrice} {ui.specialOffer}</p>}
                </div>
                <div className="shrink-0 text-right text-[15px] font-bold sm:text-base">{offer.price}                </div>
              </button>
            ))}


          </div>

          <p className="mt-8 text-2xl font-black text-[#f0008c]">Link Priv</p>
        </div>
      </section>

      {selectedOffer && paymentMethod === null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07142f]/60 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offer-preview-title"
          onClick={closeCheckout}
        >
          <div
            className="relative w-full max-w-[430px] overflow-hidden rounded-[26px] bg-white text-[#07142f] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeCheckout}
              aria-label={t.closeDetails}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-xl leading-none text-white transition hover:bg-black/75"
            >
              <span aria-hidden="true">×</span>
            </button>
            <MediaView
              src={selectedOffer.image}
              alt={selectedOffer.title}
              width={720}
              height={288}
              controls
              autoPlay
              className="h-64 w-full object-cover sm:h-72"
            />
            <div className="space-y-4 p-5 text-left sm:p-6">
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-[#f0008c]">{selectedOffer.accent}</p>
                <h2 id="offer-preview-title" className="text-2xl font-black">{selectedOffer.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#536078]">{selectedOffer.description}.</p>
              </div>
              <div className="flex items-end justify-between border-t border-[#e8ebf2] pt-4">
                <div>
                  {selectedOffer.oldPrice && <p className="text-sm text-[#536078] line-through">{selectedOffer.oldPrice}</p>}
                  <p className="text-2xl font-black text-[#f0008c]">{selectedOffer.price}</p>
                </div>
                <button
                  type="button"
                  onClick={openPayment}
                  className="rounded-xl bg-[#00f58b] px-5 py-3 text-sm font-extrabold text-[#062a1a] shadow-[0_6px_16px_rgba(57,217,138,0.3)] transition hover:bg-[#24c477]"
                >
{t.want}
                </button>
              </div>
              <button
                type="button"
                onClick={openPaypal}
                aria-label="PayPal"
                className="flex w-full items-center justify-center rounded-xl bg-[#ffc439] px-5 py-3 text-base font-extrabold italic tracking-tight text-[#003087] transition hover:bg-[#f2ba36]"
              >
                Pay<span className="text-[#009cde]">Pal</span>
              </button>
            </div>
          </div>
        </div>
      )}



      {showDownsell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07142f]/70 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="downsell-title">
          <div className="relative w-full max-w-[430px] overflow-hidden rounded-[28px] bg-white text-[#07142f] shadow-2xl">
            <button type="button" onClick={() => setShowDownsell(false)} aria-label={ui.downsellClose} className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-xl text-white">×</button>
            <div className="relative flex h-64 items-end justify-center overflow-hidden bg-[#170b25] text-center text-white sm:h-72">
  {showDownsell === "basic" ? (
  <video
  src={basicDownsellVideo}
  autoPlay
  muted
  loop
  playsInline
  preload="auto"
  aria-label={ui.videoAlt}
  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
  />
  ) : (
  <img
  src={vipDownsellImage}
  alt={ui.vipAlt}
  className="absolute inset-0 h-full w-full object-cover object-center"
  />
  )}
              <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/70 to-transparent" />
            </div>
            <div className="space-y-4 p-5 sm:p-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#f0008c]">{showDownsell === "basic" ? ui.discountLabel : showDownsell === "exclusive" ? ui.upgradeLabel : showDownsell === "exit" ? ui.exitLabel : ui.discountLabel}</p>
  <h2 id="downsell-title" className="mt-1 text-xl font-black sm:text-2xl">{showDownsell === "basic" ? ui.basicTitle : showDownsell === "exclusive" ? ui.exclusiveTitle : showDownsell === "exit" ? `${ui.exitTitle} ${ds.now}` : ui.vipTitle}</h2>
  <p className="mt-1 text-sm font-medium text-[#536078]">{showDownsell === "basic" ? ui.basicBody : showDownsell === "exclusive" ? ui.exclusiveBody : ui.generalBody}</p>
              </div>
              <div className="rounded-2xl border-2 border-[#f0008c]/25 bg-[#fff1f9] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-xs font-bold uppercase tracking-wider text-[#536078]">{ui.regularPrice}</p><p className="text-lg font-bold text-[#536078] line-through">{ds.old}</p></div>
                  <div className="text-right"><p className="text-xs font-bold uppercase tracking-wider text-[#f0008c]">{ui.todayOnly}</p><p className="text-3xl font-black text-[#f0008c]">{ds.now}</p></div>
                </div>
                <p className="mt-3 rounded-lg bg-[#f0008c] px-3 py-2 text-center text-sm font-black text-white">{ui.save} {ds.save}{showDownsell !== "basic" && ` — ${ds.percent}% ${ui.off}`}</p>
              </div>
              <button type="button" onClick={acceptDownsell} className="w-full rounded-xl bg-[#00f58b] px-5 py-3.5 text-sm font-extrabold text-[#062a1a] shadow-[0_6px_16px_rgba(57,217,138,0.3)] transition hover:bg-[#24c477]">{showDownsell === "basic" ? `${ui.acceptBasic} ${ds.now}` : showDownsell === "exclusive" ? `${ui.acceptExclusive} ${ds.now} — ${ui.save.toLowerCase()} ${ds.save}` : showDownsell === "exit" ? `${ui.acceptVip} ${ds.now}` : `${ui.acceptVip} ${ds.now} — ${ui.save.toLowerCase()} ${ds.save}`}</button>
            </div>
          </div>
        </div>
      )}

      {inviteOpen && exitChat && (
        <ExitInvite
          config={exitChat}
          onAccept={() => {
            setInviteOpen(false)
            setChatOpen(true)
          }}
          onDecline={() => setInviteOpen(false)}
        />
      )}

      {chatOpen && exitChat && <ExitChat
          config={exitChat}
          deals={chatDeals}
          previews={chatPreviews}
          onClose={() => setChatOpen(false)}
          onOffer={(deal) => {
            setChatOpen(false)
            setShowDownsell(deal === "basic" ? "basic" : "exit")
          }}
        />}
    </main>
  )
}
