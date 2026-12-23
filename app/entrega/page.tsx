import type { Metadata } from "next"
import { headers } from "next/headers"
import { after } from "next/server"
import { DeliveryExtras } from "@/components/entrega/delivery-extras"
import { InAppDelivery } from "@/components/entrega/in-app-delivery"
import { NotificationPrompt } from "@/components/entrega/notification-prompt"
import { deliveryCopy } from "@/lib/i18n/delivery-copy"
import { textDirection } from "@/lib/i18n/ui-locale"
import { PaymentStatus } from "@/components/entrega/payment-status"
import { MeetingConfirmed } from "@/components/entrega/meeting-confirmed"
import { MeetingUpsell } from "@/components/entrega/meeting-upsell"
import { getMembersConfig } from "@/lib/members/config"
import { meetingEnabledFor } from "@/lib/members/meeting"
import { meetingLocale, readMeetingGeo, resolveMeetingOffer } from "@/lib/members/meeting-offer"
import { resolveAssets } from "@/lib/admin/templates"
import { resolveCreator } from "@/lib/page/profile-copy"
import { getStripe } from "@/lib/stripe/server"
import { paypalPaidOrder } from "@/lib/paypal/server"
import { getSalesPage, recordSaleFromIntent, recordSaleFromPaypal, recordSaleFromSession } from "@/lib/admin/store"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Pagamento aprovado | Acesso liberado",
  description: "Seu pagamento foi aprovado. Acesse seu produto pelo botão abaixo.",
}

const accessLinks: Record<string, Record<string, string>> = {
  "priv-en5": {
    "priv-vip": "https://t.me/+ZPkv-9wuams2OWMx",
    "priv-basic": "https://t.me/+ZPkv-9wuams2OWMx",
    "priv-exclusive": "https://t.me/+ZPkv-9wuams2OWMx",
    "priv-vip-discount": "https://t.me/+ZPkv-9wuams2OWMx",
    "priv-basic-discount": "https://t.me/+ZPkv-9wuams2OWMx",
    "priv-exclusive-discount": "https://t.me/+ZPkv-9wuams2OWMx",
    "priv-exit-vip": "https://t.me/+ZPkv-9wuams2OWMx",
  },
  "priv-en6": {
    "priv-vip": "https://t.me/+r1wJP767rDA0Mjcx",
    "priv-basic": "https://t.me/+7UKq9MZYma5iN2Ux",
    "priv-exclusive": "https://t.me/+r1wJP767rDA0Mjcx",
    "priv-vip-discount": "https://t.me/+r1wJP767rDA0Mjcx",
    "priv-basic-discount": "https://t.me/+7UKq9MZYma5iN2Ux",
    "priv-exclusive-discount": "https://t.me/+r1wJP767rDA0Mjcx",
    "priv-exit-vip": "https://t.me/+r1wJP767rDA0Mjcx",
  },
  "priv-en8": {
    "priv-vip": "https://t.me/+r1wJP767rDA0Mjcx",
    "priv-basic": "https://t.me/+7UKq9MZYma5iN2Ux",
    "priv-exclusive": "https://t.me/+r1wJP767rDA0Mjcx",
    "priv-vip-discount": "https://t.me/+r1wJP767rDA0Mjcx",
    "priv-basic-discount": "https://t.me/+7UKq9MZYma5iN2Ux",
    "priv-exclusive-discount": "https://t.me/+r1wJP767rDA0Mjcx",
    "priv-exit-vip": "https://t.me/+r1wJP767rDA0Mjcx",
  },
}

// O encontro só conta como comprado se a Stripe confirmar o pagamento ligado a esta mesma compra.
async function verifyMeetingPayment(sessionId: string | undefined, product: string, parentRef: string) {
  if (!sessionId || !/^cs_[A-Za-z0-9_]{10,200}$/.test(sessionId)) return false
  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId)
    const meta = session.metadata ?? {}
    return session.payment_status === "paid" && meta.source === "meeting-upsell" && meta.meetingProduct === product && meta.parentRef === parentRef
  } catch {
    return false
  }
}

export default async function EntregaPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; session_id?: string; payment_intent?: string; paypal_order?: string; upsell?: string; meeting_session?: string }>
}) {
  const { product, session_id: sessionId, payment_intent: paymentIntentId, paypal_order: paypalOrderId, upsell, meeting_session: meetingSession } = await searchParams
  const refId = paymentIntentId || sessionId || paypalOrderId
  const geo = readMeetingGeo(await headers())
  const uiLocale = meetingLocale(geo)
  const copy = deliveryCopy(uiLocale)
  let accessUrl: string | undefined
  let paid = false
  let failed = false
  let paidCurrency: string | undefined
  const page = product ? await getSalesPage(product).catch(() => null) : null
  const linkFor = (offerId: string) =>
    page
      ? offerId.startsWith("priv-basic") ? page.deliveryLinkBasic || page.deliveryLink : page.deliveryLink
      : product ? accessLinks[product]?.[offerId] : undefined

  if (product && (page || accessLinks[product])) {
    try {
      if (paymentIntentId) {
        const intent = await getStripe().paymentIntents.retrieve(paymentIntentId)
        const offerId = intent.metadata?.offerId
        if (intent.status === "succeeded" && intent.metadata?.deliveryProduct === product && offerId) {
          accessUrl = linkFor(offerId)
          paid = true
          paidCurrency = intent.currency
          after(() => recordSaleFromIntent(intent).catch(() => {}))
        } else if (intent.status === "canceled" || intent.status === "requires_payment_method") {
          failed = true
        }
      } else if (sessionId) {
        const session = await getStripe().checkout.sessions.retrieve(sessionId)
        const offerId = session.metadata?.offerId
        const deliveryProduct = session.metadata?.deliveryProduct
        if (session.mode === "payment" && session.payment_status === "paid" && deliveryProduct === product && offerId) {
          accessUrl = linkFor(offerId)
          paid = true
          paidCurrency = session.currency ?? undefined
          after(() => recordSaleFromSession(session).catch(() => {}))
        } else if (session.status === "expired") {
          failed = true
        }
      } else if (paypalOrderId) {
        const sale = await paypalPaidOrder(paypalOrderId)
        if (sale && sale.deliveryProduct === product) {
          accessUrl = linkFor(sale.offerId)
          paid = true
          paidCurrency = sale.currency
          after(() => recordSaleFromPaypal(sale).catch(() => {}))
        }
      }
    } catch (error) {
      console.error("[stripe-delivery] payment verification failed", error instanceof Error ? error.message : "unknown")
    }
  }

  const meetingEligible = Boolean(product) && paid && Boolean(refId) && meetingEnabledFor(product as string)
  const meetingPaid = meetingEligible && (await verifyMeetingPayment(meetingSession, product as string, refId as string))
  const meetingOffer = meetingEligible && !meetingPaid && upsell !== "1"
  const meetingCreator = meetingOffer ? resolveCreator(product as string, page?.creator) : null
  const meetingImage = meetingOffer && page ? resolveAssets(page).profileImage : undefined
  const meetingPrice = meetingOffer ? await resolveMeetingOffer({ paidCurrency, geo }) : null
  const meetingNode = (
    <>
      {meetingPrice && meetingCreator && (
        <MeetingUpsell
          refId={refId as string}
          creatorName={meetingCreator.name}
          creatorImage={meetingImage}
          locale={meetingPrice.locale}
          currency={meetingPrice.currency}
          minor={meetingPrice.minor}
        />
      )}
    </>
  )

  const inApp = Boolean(product) && paid && (await getMembersConfig()).inAppDelivery.includes(product as string)
  if (inApp) {
    return (
      <>
        {meetingPaid && <MeetingConfirmed locale={uiLocale} />}
        <InAppDelivery refId={refId as string} product={product as string} fromUpsell={upsell === "1"} locale={uiLocale} />
        {meetingNode}
      </>
    )
  }

  if (!accessUrl) {
    const hasPaymentReference = Boolean(refId)
    const mode = failed ? "failed" : hasPaymentReference ? "waiting" : "missing"
    return <PaymentStatus mode={mode} locale={uiLocale} />
  }

  return (
    <>
    {meetingPaid && <MeetingConfirmed locale={uiLocale} />}
    {meetingNode}
    <main className="flex min-h-screen items-center justify-center bg-[#0b0d0f] px-5 py-12 text-white" dir={textDirection(uiLocale)} lang={uiLocale}>
      <section className="w-full max-w-lg rounded-[2rem] border border-white/10 bg-[#15181c] p-7 text-center shadow-2xl shadow-black/30 sm:p-10">
        {accessUrl && (
          <>
            <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10 text-3xl text-emerald-300" aria-hidden="true">
              ✓
            </div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-300">
              {copy.confirmed}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {copy.pageTitle}
            </h1>
            <p className="mx-auto mt-4 max-w-md text-base leading-7 text-white/65">
              {copy.pageBody}
            </p>
            <a
              href={accessUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex w-full items-center justify-center rounded-xl bg-emerald-400 px-6 py-4 text-sm font-bold text-[#07110c] transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#15181c]"
            >
              {copy.access}
            </a>
            <p className="mt-5 text-xs leading-5 text-white/40">
              {copy.telegramHint}
            </p>
            {refId && <DeliveryExtras refId={refId} locale={uiLocale} />}
          </>
        )}
      </section>
    </main>
    <NotificationPrompt locale={uiLocale} />
    </>
  )
}
