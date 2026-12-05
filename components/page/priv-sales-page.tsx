"use client"

import useSWR from "swr"
import { ShieldCheck } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { chineseTranslation, currencyConfig, hindiTranslation, localizedUi, resolvePrivLocalization, type DisplayCurrency, type PrivLocale } from "@/lib/page/localization"
import type { PrivAssets } from "@/lib/admin/templates"
import type { OfferKey, OfferPrice } from "@/lib/admin/types"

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

const clean = (text: string) =>
  text
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim()

function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-extrabold tracking-tight ${className}`}>
      In <span className="text-home-accent">Priv</span>
    </span>
  )
}

function track(type: "view" | "click" | "checkout", target: string, offer?: string) {
  const body = JSON.stringify({ type, target, offer })
  if (navigator.sendBeacon?.("/api/admin/track", new Blob([body], { type: "application/json" }))) return
  void fetch("/api/admin/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {})
}

type PrivSalesPageProps = {
  slug: string
  assets: PrivAssets
  prices: Record<OfferKey, OfferPrice>
}

export default function PrivSalesPage({ slug, assets, prices }: PrivSalesPageProps) {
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
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | null>(null)
   const [showDownsell, setShowDownsell] = useState<"vip" | "basic" | "exclusive" | "exit" | false>(false)

  const t = translations[locale]
  const ui = localizedUi[locale]
  const exitOfferShown = useRef(false)

  useEffect(() => {
    const handleExitIntent = (event: MouseEvent) => {
      if (event.clientY <= 0 && !exitOfferShown.current && !selectedOffer && !showDownsell) {
        exitOfferShown.current = true
        setShowDownsell("exit")
      }
    }
    document.addEventListener("mouseout", handleExitIntent)
    return () => document.removeEventListener("mouseout", handleExitIntent)
  }, [selectedOffer, showDownsell])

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

  const localizedOffers = useMemo(() => offers.map((offer) => ({
    ...offer,
    title: clean(offer.id === "priv-vip" ? t.vip : offer.id === "priv-basic" ? t.basic : t.exclusive),
    description: clean(offer.id === "priv-vip" ? t.vipDescription : offer.id === "priv-basic" ? t.basicDescription : t.exclusiveDescription),
    price: formatPrice(offer.price, currency, prices[offer.key]),
    oldPrice: offer.oldPrice ? formatPrice(offer.oldPrice, currency) : undefined,
  })), [offers, prices, t, currency])

  const handleOfferClick = (offer: Offer) => {
    track("click", slug, offer.id)
    setSelectedOffer(offer)
    setPaymentMethod(null)
  }

  const startCheckout = async (offerId: string) => {
    setPaymentMethod("stripe")
    track("checkout", slug, offerId)

    try {
      const response = await fetch("/api/stripe/create-priv-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId,
          currency,
          locale,
          deliveryProduct: slug,
          requestId: crypto.randomUUID(),
        }),
      })
      const result = await response.json()
      if (!response.ok || !result.checkoutUrl) {
        throw new Error(result.error || "Não foi possível iniciar o checkout Stripe.")
      }

      window.location.assign(result.checkoutUrl)
    } catch (error) {
      setPaymentMethod(null)
      window.alert(error instanceof Error ? error.message : "Não foi possível iniciar o checkout Stripe.")
    }
  }

  const openPayment = async () => {
    if (selectedOffer) await startCheckout(selectedOffer.id)
  }

  const closeCheckout = () => {
    setSelectedOffer(null)
    setPaymentMethod(null)
    setShowDownsell(false)
  }

  const dismissCheckout = () => {
    const shouldOfferDownsell = paymentMethod === "stripe"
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

  return (
    <main className="home-page min-h-dvh px-4 pb-10 pt-5 text-home-ink">
      <header className="mx-auto mb-4 flex w-full max-w-[560px] items-center justify-center">
        <BrandMark className="text-[26px]" />
      </header>

      <section className="clay-panel mx-auto w-full max-w-[560px] overflow-hidden">
        <div className="relative z-10 h-[150px] overflow-visible bg-[#f6ead9]">
          <img src={coverImage} alt="Capa do perfil" width={720} height={150} fetchPriority="high" className="block h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/10" />
          <img
            src={profileImage}
            alt="Foto do perfil"
            width={104}
            height={104}
            className="absolute bottom-[-34px] left-1/2 z-20 h-[104px] w-[104px] -translate-x-1/2 rounded-full border-[6px] border-[#fffaf3] object-cover shadow-[0_10px_20px_-8px_rgba(226,130,60,0.45)]"
          />
        </div>

        <div className="relative z-0 px-5 pb-7 pt-12 text-center sm:px-10">
          <h1 className="font-display mx-auto max-w-[460px] text-balance text-[22px] font-extrabold leading-[1.2] tracking-tight sm:text-[26px]">
            {clean(t.flash)}
          </h1>
          <p className="mx-auto mt-3 max-w-[440px] text-pretty text-[15px] font-semibold leading-relaxed text-home-accent-deep">
            {clean(t.vipOffer)} {clean(t.firstAlbum)}
          </p>
          <div className="clay-well mx-auto mt-5 w-fit px-5 py-2.5">
            <p className="text-[15px] font-bold leading-tight">{clean(t.daily)}</p>
            <p className="mt-0.5 text-[13px] font-medium text-home-muted">{clean(t.photos)}</p>
          </div>

          <div className="home-stagger mt-7 space-y-4 text-left">
            {localizedOffers.map((offer) => (
              <button
                key={offer.id}
                type="button"
                onClick={() => handleOfferClick(offer)}
                className="clay-key group flex min-h-[76px] w-full items-center gap-3.5 rounded-3xl px-3.5 py-3 text-left"
              >
                {offer.image ? (
                  <img
                    src={offer.image}
                    alt={offer.title}
                    width={56}
                    height={56}
                    loading="lazy"
                    className="h-14 w-14 shrink-0 rounded-2xl object-cover shadow-[0_8px_14px_-6px_rgba(226,130,60,0.4)]"
                  />
                ) : (
                  <div className="clay-orange flex h-14 w-14 shrink-0 items-center justify-center !rounded-2xl text-center text-[10px] font-black uppercase">
                    {offer.accent}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[15px] font-bold leading-snug sm:text-base">{offer.title}</p>
                  <p className="mt-0.5 text-[13px] font-medium leading-snug text-home-muted">{offer.description}</p>
                  {offer.oldPrice && <p className="mt-0.5 text-[12px] font-semibold leading-snug text-home-accent-deep">{ui.offerFrom} {offer.oldPrice} {ui.specialOffer}</p>}
                </div>
                <div className="clay-well shrink-0 px-3 py-1.5 text-right text-[15px] font-extrabold text-home-accent-deep sm:text-base">{offer.price}</div>
              </button>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-center gap-2">
            <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-home-muted">
              <ShieldCheck className="h-4 w-4 text-home-accent" aria-hidden="true" />
              {t.labels.securedBy}
            </p>
            <BrandMark className="text-xl" />
          </div>
        </div>
      </section>

      {selectedOffer && paymentMethod === null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2a1608]/50 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offer-preview-title"
          onClick={closeCheckout}
        >
          <div
            className="relative w-full max-w-[430px] overflow-hidden rounded-[26px] clay-panel text-home-ink"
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
            <img
              src={selectedOffer.image}
              alt={selectedOffer.title}
              width={720}
              height={288}
              className="h-64 w-full object-cover sm:h-72"
            />
            <div className="space-y-4 p-5 text-left sm:p-6">
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-home-accent-deep">{selectedOffer.accent}</p>
                <h2 id="offer-preview-title" className="text-2xl font-black">{selectedOffer.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-home-muted">{selectedOffer.description}.</p>
              </div>
              <div className="flex items-end justify-between border-t border-[#f0dcc6] pt-4">
                <div>
                  {selectedOffer.oldPrice && <p className="text-sm text-home-muted line-through">{selectedOffer.oldPrice}</p>}
                  <p className="text-2xl font-black text-home-accent-deep">{selectedOffer.price}</p>
                </div>
                <button
                  type="button"
                  onClick={openPayment}
                  className="clay-orange px-5 py-3 text-sm font-extrabold"
                >
{t.want}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}



      {showDownsell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2a1608]/60 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="downsell-title">
          <div className="relative w-full max-w-[430px] overflow-hidden rounded-[28px] clay-panel text-home-ink">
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
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-home-accent-deep">{showDownsell === "basic" ? ui.discountLabel : showDownsell === "exclusive" ? ui.upgradeLabel : showDownsell === "exit" ? ui.exitLabel : ui.discountLabel}</p>
  <h2 id="downsell-title" className="mt-1 text-xl font-black sm:text-2xl">{showDownsell === "basic" ? ui.basicTitle : showDownsell === "exclusive" ? ui.exclusiveTitle : showDownsell === "exit" ? `${ui.exitTitle} ${formatPrice("$3.00", currency)}` : ui.vipTitle}</h2>
  <p className="mt-1 text-sm font-medium text-home-muted">{showDownsell === "basic" ? ui.basicBody : showDownsell === "exclusive" ? ui.exclusiveBody : ui.generalBody}</p>
              </div>
              <div className="clay-well p-4">
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-xs font-bold uppercase tracking-wider text-home-muted">{ui.regularPrice}</p><p className="text-lg font-bold text-home-muted line-through">{formatPrice(showDownsell === "basic" ? "$3.60" : "$10.00", currency)}</p></div>
                  <div className="text-right"><p className="text-xs font-bold uppercase tracking-wider text-home-accent-deep">{ui.todayOnly}</p><p className="text-3xl font-black text-home-accent-deep">{formatPrice(showDownsell === "basic" ? "$2.99" : showDownsell === "exclusive" ? "$6.00" : showDownsell === "exit" ? "$3.00" : "$5.00", currency)}</p></div>
                </div>
                <p className="mt-3 rounded-full bg-home-accent px-3 py-2 text-center text-sm font-black text-white">{ui.save} {formatPrice(showDownsell === "basic" ? "$0.61" : showDownsell === "exclusive" ? "$4.00" : showDownsell === "exit" ? "$7.00" : "$5.00", currency)}{showDownsell !== "basic" && ` — ${showDownsell === "exclusive" ? "40%" : showDownsell === "exit" ? "70%" : "50%"} ${ui.off}`}</p>
              </div>
              <button type="button" onClick={acceptDownsell} className="clay-orange w-full px-5 py-3.5 text-sm font-extrabold">{showDownsell === "basic" ? `${ui.acceptBasic} ${formatPrice("$2.99", currency)}` : showDownsell === "exclusive" ? `${ui.acceptExclusive} ${formatPrice("$6.00", currency)} — ${ui.save.toLowerCase()} ${formatPrice("$4.00", currency)}` : showDownsell === "exit" ? `${ui.acceptVip} ${formatPrice("$3.00", currency)}` : `${ui.acceptVip} ${formatPrice("$5.00", currency)} — ${ui.save.toLowerCase()} ${formatPrice("$5.00", currency)}`}</button>
            </div>
          </div>
        </div>
      )}

    </main>
  )
}
