import { NextResponse } from "next/server"
import { z } from "zod"
import { getStripe } from "@/lib/stripe/server"
import { verifyPaidRef } from "@/lib/members/entitlements"
import { MEETING_UPSELL, deliveryUrl, meetingCopy, meetingEnabledFor } from "@/lib/members/meeting"
import { readMeetingGeo, resolveMeetingOffer } from "@/lib/members/meeting-offer"

export const dynamic = "force-dynamic"

const bodySchema = z.object({
  ref: z.string().regex(/^[A-Za-z0-9_-]{10,200}$/),
  requestId: z.string().regex(/^[a-zA-Z0-9_-]{16,100}$/),
})

// Preço, moeda e página vêm do código; o navegador só informa qual compra paga está pedindo o encontro.
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Pedido inválido." }, { status: 400 })
  const { ref, requestId } = parsed.data

  try {
    const grant = await verifyPaidRef(ref)
    if (!grant) return NextResponse.json({ error: "Pagamento original não confirmado." }, { status: 402 })
    if (!meetingEnabledFor(grant.pageSlug)) return NextResponse.json({ error: "Oferta indisponível." }, { status: 404 })

    const origin = new URL(request.url).origin
    const backTo = deliveryUrl(origin, grant.pageSlug, ref)
    const geo = readMeetingGeo(request.headers)
    const offer = await resolveMeetingOffer({ paidCurrency: grant.currency, geo })
    const metadata = {
      source: "meeting-upsell",
      meetingProduct: grant.pageSlug,
      parentRef: ref,
      country: geo.country,
      currency: offer.currency,
      amountUsd: MEETING_UPSELL.priceUsd.toFixed(2),
    }

    const session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: offer.currency.toLowerCase(),
              unit_amount: offer.minor,
              product_data: { name: meetingCopy(offer.locale).productName },
            },
          },
        ],
        locale: offer.checkoutLocale,
        success_url: `${backTo}&meeting_session={CHECKOUT_SESSION_ID}`,
        cancel_url: backTo,
        metadata,
        payment_intent_data: { metadata },
      },
      { idempotencyKey: `meeting-${requestId}` },
    )
    if (!session.url) return NextResponse.json({ error: "A Stripe não retornou a URL do checkout." }, { status: 502 })
    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error("[meeting-checkout] falha", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível iniciar o pagamento. Tente novamente." }, { status: 500 })
  }
}
