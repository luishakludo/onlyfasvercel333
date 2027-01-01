import { NextResponse } from "next/server"
import { z } from "zod"
import { refFromRequest } from "@/lib/admin/ref"
import { getSalesPage } from "@/lib/admin/store"
import { pagePath } from "@/lib/admin/types"
import { isSupportedCurrency } from "@/lib/pricing/currencies"
import { getRates } from "@/lib/pricing/rates"
import { isOfferId, minorToUsd, resolveOffer } from "@/lib/pricing/resolve"
import { STRIPE_SECRET_KEY } from "@/lib/stripe/keys"
import { getStripe } from "@/lib/stripe/server"

const bodySchema = z.object({
  offerId: z.string(),
  currency: z.string(),
  locale: z.enum(["en", "es", "pt", "hi", "zh"]).optional(),
  deliveryProduct: z.string().min(1).max(60),
  requestId: z.string().min(8).max(80),
})

// Checkout hospedado da Stripe: o valor é sempre recalculado aqui a partir do banco,
// o mesmo cálculo que a página usa para exibir o preço.
export async function POST(request: Request) {
  // O checkout hospedado só precisa da chave secreta (a pública não é usada aqui).
  if (!STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: "Pagamento indisponível no momento." }, { status: 503 })
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 })
  const { offerId, deliveryProduct, locale, requestId } = parsed.data
  const currency = parsed.data.currency.toUpperCase()

  const page = await getSalesPage(deliveryProduct).catch(() => null)
  if (!page || !page.active || !isOfferId(offerId) || !isSupportedCurrency(currency)) {
    return NextResponse.json({ error: "Oferta indisponível." }, { status: 400 })
  }

  const rates = await getRates()
  const country = (request.headers.get("x-vercel-ip-country") ?? "").toUpperCase().slice(0, 2)
  const { minor } = resolveOffer(page, offerId, currency, rates, country)
  if (!Number.isFinite(minor) || minor <= 0) {
    return NextResponse.json({ error: "Preço inválido." }, { status: 400 })
  }

  const origin = new URL(request.url).origin
  const metadata = {
    source: "inpriv",
    offerId,
    deliveryProduct,
    country,
    amountUsd: minorToUsd(minor, currency, rates).toFixed(2),
    ref: refFromRequest(request) ?? "",
  }

  try {
    const session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: currency.toLowerCase(),
              unit_amount: minor,
              product_data: { name: "Acesso a conteúdo digital" },
            },
          },
        ],
        success_url: `${origin}/entrega?product=${encodeURIComponent(deliveryProduct)}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}${pagePath(page)}?checkout=cancelled`,
        locale: locale && locale !== "hi" ? locale : "auto",
        metadata,
        payment_intent_data: { metadata },
      },
      { idempotencyKey: `inpriv-hosted-${requestId}` },
    )

    if (!session.url) {
      return NextResponse.json({ error: "A Stripe não retornou a URL do checkout." }, { status: 502 })
    }
    return NextResponse.json({ checkoutUrl: session.url })
  } catch (error) {
    console.error("[stripe-page-checkout] falha", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível iniciar o checkout Stripe." }, { status: 502 })
  }
}
