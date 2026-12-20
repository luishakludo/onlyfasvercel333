"use client"

import useSWR from "swr"
import { ShieldCheck } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { chineseTranslation, hindiTranslation, localizedUi, resolvePrivLocalization, type PrivLocale } from "@/lib/page/localization"
import { formatMinor } from "@/lib/pricing/currencies"
import { trackEvent } from "@/lib/track-client"
import { armHistoryGuard } from "@/lib/landing/history-guard"
import type { OfferId, PricingTable } from "@/lib/pricing/resolve"
import type { PrivAssets } from "@/lib/admin/templates"
import { PROFILE_COPY, creatorForSlug, type Creator } from "@/lib/page/profile-copy"
import { resolveLook } from "@/lib/admin/look"
import type { PageLook } from "@/lib/admin/types"
import InPrivCheckout, { type CheckoutOffer } from "./inpriv-checkout"
import { MediaView } from "./media-view"
import { PlanDialog } from "./plan-dialog"
import { ExitPopup, OfferScreen } from "./offer-screens"
import { PlanList } from "./plan-list"
import { ProfileHeader } from "./profile-header"
import { SecureFooter } from "./secure-footer"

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

type Offer = CheckoutOffer & { id: OfferId; price: string; oldPrice?: string }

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

const track = trackEvent

type PrivSalesPageProps = {
  slug: string
  assets: PrivAssets
  publishableKey: string
  initialTable: PricingTable
  creator?: Creator
  look?: PageLook
}

const INTL_LOCALES: Record<PrivLocale, string> = { en: "en-US", es: "es-ES", pt: "pt-BR", hi: "hi-IN", zh: "zh-CN" }

type Downsell = "vip" | "basic" | "exclusive" | "exit"

export default function PrivSalesPage({ slug, assets, publishableKey, initialTable, creator: creatorProp, look }: PrivSalesPageProps) {
  const creator = creatorProp ?? creatorForSlug(slug)
  const { coverImage, profileImage, vipDownsellImage, basicDownsellVideo } = assets
  const baseOffers = useMemo(() => [
    { id: "priv-vip" as const, accent: "VIP", image: assets.offerImages.vip },
    { id: "priv-basic" as const, accent: "BASIC", image: assets.offerImages.basic },
    { id: "priv-exclusive" as const, accent: "EXCLUSIVE", image: assets.offerImages.exclusive },
  ], [assets])

  const { data: geo } = useSWR<{ country?: string }>("/api/geo", fetcher)
  const [locale, setLocale] = useState<Locale>("en")
  const [currencyChoice, setCurrencyChoice] = useState<string>()
  const { data: tableData } = useSWR<PricingTable>(
    `/api/pricing?slug=${encodeURIComponent(slug)}${currencyChoice ? `&currency=${currencyChoice}` : ""}`,
    fetcher,
    { fallbackData: currencyChoice ? undefined : initialTable, keepPreviousData: true, revalidateOnFocus: false },
  )
  const table = tableData ?? initialTable
  const loadingPrice = Boolean(currencyChoice) && table.currency !== currencyChoice
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null)
  const [checkoutTarget, setCheckoutTarget] = useState<CheckoutOffer | null>(null)
  const [showDownsell, setShowDownsell] = useState<Downsell | false>(false)
  const resolvedLook = resolveLook(slug, look)
  const isPage3Clone = resolvedLook === "page3"
  const redesign = true
  const isPage2Style = resolvedLook === "page2" || isPage3Clone
  const useStripeHostedCheckout = isPage3Clone
  const [redirectingToStripe, setRedirectingToStripe] = useState(false)

  const t = translations[locale]
  const ui = localizedUi[locale]
  const exitOfferShown = useRef(false)

  const exitBlocked = Boolean(selectedOffer || checkoutTarget || showDownsell)

  useEffect(() => {
    if (isPage2Style) return
    const handleExitIntent = (event: MouseEvent) => {
      if (event.clientY <= 0 && !exitOfferShown.current && !exitBlocked) {
        exitOfferShown.current = true
        setShowDownsell("exit")
      }
    }
    document.addEventListener("mouseout", handleExitIntent)
    return () => document.removeEventListener("mouseout", handleExitIntent)
  }, [exitBlocked])

  // Mobile has no mouse leaving the window: catch the browser back button instead.
  useEffect(() => {
    if (!redesign || isPage2Style) return
    const disarmGuard = armHistoryGuard({ exitGuard: true })
    const handlePop = () => {
      if (exitOfferShown.current) return
      exitOfferShown.current = true
      window.history.pushState({ exitGuard: true }, "")
      setShowDownsell("exit")
    }
    window.addEventListener("popstate", handlePop)
    return () => {
      disarmGuard()
      window.removeEventListener("popstate", handlePop)
    }
  }, [redesign])

  const viewTracked = useRef(false)
  useEffect(() => {
    if (viewTracked.current) return
    viewTracked.current = true
    track("view", slug)
  }, [slug])

  useEffect(() => {
    setLocale(resolvePrivLocalization(geo?.country, navigator.language).locale)
  }, [geo?.country])

  const intlLocale = INTL_LOCALES[locale]
  const fmt = (minor: number) => formatMinor(minor, table.currency, intlLocale)

  const localizedOffers: Offer[] = useMemo(() => baseOffers.map((offer) => {
    const price = table.offers[offer.id]
    return {
      ...offer,
      title: clean(offer.id === "priv-vip" ? t.vip : offer.id === "priv-basic" ? t.basic : t.exclusive),
      description: clean(offer.id === "priv-vip" ? t.vipDescription : offer.id === "priv-basic" ? t.basicDescription : t.exclusiveDescription),
      price: formatMinor(price.minor, table.currency, intlLocale),
      oldPrice: price.oldMinor ? formatMinor(price.oldMinor, table.currency, intlLocale) : undefined,
    }
  }), [baseOffers, table, t, intlLocale])

  const downsellOfferId: OfferId | null =
    showDownsell === "vip" ? "priv-vip-discount"
      : showDownsell === "basic" ? "priv-basic-discount"
        : showDownsell === "exclusive" ? "priv-exclusive-discount"
          : showDownsell === "exit" ? "priv-exit-vip"
            : null
  useEffect(() => {
    if (downsellOfferId) track("downsell_view", slug, downsellOfferId)
  }, [downsellOfferId, slug])

  const closeDownsell = () => {
    if (downsellOfferId) track("downsell_close", slug, downsellOfferId)
    setShowDownsell(false)
  }
  const downsellPrice = downsellOfferId ? table.offers[downsellOfferId] : null
  const downsellOld = downsellPrice?.oldMinor ?? 0
  const downsellSave = Math.max(downsellOld - (downsellPrice?.minor ?? 0), 0)
  const downsellPercent = downsellOld > 0 ? Math.round((downsellSave / downsellOld) * 100) : 0
  const downsellTitle = showDownsell === "basic" ? ui.basicTitle : showDownsell === "exclusive" ? ui.exclusiveTitle : showDownsell === "exit" ? ui.exitTitle : ui.vipTitle
  const downsellBody = showDownsell === "basic" ? ui.basicBody : showDownsell === "exclusive" ? ui.exclusiveBody : ui.generalBody
  const downsellLabel = showDownsell === "exclusive" ? ui.upgradeLabel : showDownsell === "exit" ? ui.exitLabel : ui.discountLabel

  const handleOfferClick = (offer: Offer) => {
    track("click", slug, offer.id)
    setSelectedOffer(offer)
  }

  const startStripeHostedCheckout = async (offerId: OfferId) => {
    if (redirectingToStripe) return
    setRedirectingToStripe(true)
    try {
      const response = await fetch("/api/stripe/create-page-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId,
          currency: table.currency,
          locale,
          deliveryProduct: slug,
          requestId: crypto.randomUUID(),
        }),
      })
      const result = (await response.json().catch(() => ({}))) as { checkoutUrl?: string; error?: string }
      if (!response.ok || !result.checkoutUrl) {
        window.alert(result.error || t.labels.somethingWrong)
        setRedirectingToStripe(false)
        return
      }
      window.location.assign(result.checkoutUrl)
    } catch {
      window.alert(t.labels.networkError)
      setRedirectingToStripe(false)
    }
  }

  const openPayment = () => {
    if (!selectedOffer) return
    track("checkout", slug, selectedOffer.id)
    if (useStripeHostedCheckout) {
      void startStripeHostedCheckout(selectedOffer.id)
      return
    }
    const { id, title, description, image, accent } = selectedOffer
    setCheckoutTarget({ id, title, description, image, accent })
    setSelectedOffer(null)
  }

  const closeDetails = () => {
    const closedId = selectedOffer?.id
    if (closedId) track("popup_close", slug, closedId)
    setSelectedOffer(null)
    if (!redesign || isPage2Style) return
    setShowDownsell(closedId === "priv-vip" ? "vip" : closedId === "priv-basic" ? "basic" : closedId === "priv-exclusive" ? "exclusive" : false)
  }

  const closeCheckout = () => {
    const closedId = checkoutTarget?.id
    setCheckoutTarget(null)
    if (isPage2Style) return
    setShowDownsell(closedId === "priv-vip" ? "vip" : closedId === "priv-basic" ? "basic" : closedId === "priv-exclusive" ? "exclusive" : false)
  }

  const acceptDownsell = () => {
    if (!showDownsell || !downsellOfferId) return
    track("checkout", slug, downsellOfferId)
    setCheckoutTarget({
      id: downsellOfferId,
      title: redesign ? PROFILE_COPY[locale].plans.vip : downsellTitle,
      description: redesign ? PROFILE_COPY[locale].offer.included[0] : downsellBody,
      image: showDownsell === "basic" ? undefined : vipDownsellImage,
      accent: "VIP",
    })
    setShowDownsell(false)
  }

  return (
    <main className="home-page min-h-dvh px-4 pb-10 pt-5 text-home-ink">
      <header className="mx-auto mb-4 flex w-full max-w-[560px] items-center justify-center">
        <BrandMark className="text-[26px]" />
      </header>

      {redesign ? (
        <section className="page-card mx-auto w-full max-w-[560px] overflow-hidden pb-9">
          <ProfileHeader
            coverImage={coverImage}
            profileImage={profileImage}
            locale={locale}
            intlLocale={intlLocale}
            bio={creator.bio ?? clean(t.daily)}
            creator={creator}
            expandableBio={isPage3Clone}
            mirrorCover={!isPage3Clone}
          />
  <div className="px-5 pt-10 sm:px-7">
  <PlanList
              offers={localizedOffers}
              locale={locale}
              onSelect={(id) => {
                const offer = localizedOffers.find((item) => item.id === id)
                if (offer) handleOfferClick(offer)
              }}
            />
            <SecureFooter locale={locale} />
          </div>
        </section>
      ) : (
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
                  <MediaView
                    src={offer.image}
                    alt={offer.title}
                    width={56}
                    height={56}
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
      )}

      {selectedOffer && redesign && (
        <PlanDialog
          id={selectedOffer.id}
          name={PROFILE_COPY[locale].plans[selectedOffer.id === "priv-vip" ? "vip" : selectedOffer.id === "priv-exclusive" ? "exclusive" : "basic"]}
          image={selectedOffer.image}
          price={selectedOffer.price}
          oldPrice={selectedOffer.oldPrice}
          lines={[
            clean(selectedOffer.description),
            clean(t.daily),
            clean(t.photos),
            ...(selectedOffer.id === "priv-vip" ? [`${clean(t.vipOffer)} ${clean(t.firstAlbum)}`] : []),
          ]}
          locale={locale}
          confirmLabel={redirectingToStripe ? t.labels.processing : t.want}
          closeLabel={t.closeDetails}
          squareMedia={isPage2Style}
          onConfirm={openPayment}
          onClose={closeDetails}
        />
      )}

      {selectedOffer && !redesign && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2a1608]/50 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offer-preview-title"
          onClick={closeDetails}
        >
          <div
            className="relative w-full max-w-[430px] overflow-hidden rounded-[26px] clay-panel text-home-ink"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeDetails}
              aria-label={t.closeDetails}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-xl leading-none text-white transition hover:bg-black/75"
            >
              <span aria-hidden="true">×</span>
            </button>
            {selectedOffer.image && (
              <MediaView
                src={selectedOffer.image}
                alt={selectedOffer.title}
                width={720}
                height={288}
                controls
                className="h-64 w-full object-cover sm:h-72"
              />
            )}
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
      {checkoutTarget && (
        <InPrivCheckout
          offer={checkoutTarget}
          slug={slug}
          publishableKey={publishableKey}
          currency={table.currency}
          minor={table.offers[checkoutTarget.id as OfferId].minor}
          oldMinor={table.offers[checkoutTarget.id as OfferId].oldMinor}
          loadingPrice={loadingPrice}
          uiLocale={locale}
          labels={t.labels}
          onCurrencyChange={setCurrencyChoice}
          onClose={closeCheckout}
        />
      )}

      {showDownsell && redesign && downsellPrice && (
        showDownsell === "exit" ? (
          <ExitPopup
            copy={PROFILE_COPY[locale].offer}
            video={basicDownsellVideo}
            price={{ now: fmt(downsellPrice.minor), old: fmt(downsellOld), save: fmt(downsellSave), percent: downsellPercent }}
            onAccept={acceptDownsell}
            onClose={closeDownsell}
          />
        ) : (
          <OfferScreen
            kind={showDownsell}
            copy={PROFILE_COPY[locale].offer}
            image={vipDownsellImage}
            price={{ now: fmt(downsellPrice.minor), old: fmt(downsellOld), save: fmt(downsellSave), percent: downsellPercent }}
            onAccept={acceptDownsell}
            onBack={closeDownsell}
          />
        )
      )}

      {showDownsell && !redesign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2a1608]/60 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="downsell-title">
          <div className="relative w-full max-w-[430px] overflow-hidden rounded-[28px] clay-panel text-home-ink">
            <button type="button" onClick={closeDownsell} aria-label={ui.downsellClose} className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-xl text-white">×</button>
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
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-home-accent-deep">{downsellLabel}</p>
                <h2 id="downsell-title" className="mt-1 text-xl font-black sm:text-2xl">{showDownsell === "exit" && downsellPrice ? `${downsellTitle} ${fmt(downsellPrice.minor)}` : downsellTitle}</h2>
                <p className="mt-1 text-sm font-medium text-home-muted">{downsellBody}</p>
              </div>
              {downsellPrice && (
                <>
                  <div className="clay-well p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div><p className="text-xs font-bold uppercase tracking-wider text-home-muted">{ui.regularPrice}</p><p className="text-lg font-bold text-home-muted line-through">{fmt(downsellOld)}</p></div>
                      <div className="text-right"><p className="text-xs font-bold uppercase tracking-wider text-home-accent-deep">{ui.todayOnly}</p><p className="text-3xl font-black text-home-accent-deep">{fmt(downsellPrice.minor)}</p></div>
                    </div>
                    <p className="mt-3 rounded-full bg-home-accent px-3 py-2 text-center text-sm font-black text-white">{ui.save} {fmt(downsellSave)}{showDownsell !== "basic" && ` — ${downsellPercent}% ${ui.off}`}</p>
                  </div>
                  <button type="button" onClick={acceptDownsell} className="clay-orange w-full px-5 py-3.5 text-sm font-extrabold">
                    {showDownsell === "basic" ? ui.acceptBasic : showDownsell === "exclusive" ? ui.acceptExclusive : ui.acceptVip} {fmt(downsellPrice.minor)}
                    {(showDownsell === "vip" || showDownsell === "exclusive") && ` — ${ui.save.toLowerCase()} ${fmt(downsellSave)}`}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

    </main>
  )
}
