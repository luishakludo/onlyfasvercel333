import { NextResponse } from "next/server"
import { z } from "zod"
import { refFromRequest } from "@/lib/admin/ref"
import { getSalesPage } from "@/lib/admin/store"
import { isSupportedCurrency } from "@/lib/pricing/currencies"
import { getRates } from "@/lib/pricing/rates"
import { isOfferId, minorToUsd, resolveOffer } from "@/lib/pricing/resolve"
import { STRIPE_KEYS_MISSING } from "@/lib/stripe/keys"
import { getStripe } from "@/lib/stripe/server"

const bodySchema = z.object({
  offerId: z.string(),
  currency: z.string(),
  deliveryProduct: z.string().min(1).max(60),
  email: z.string().email().max(254).optional(),
  requestId: z.string().min(8).max(80),
})

export async function POST(request: Request) {
  if (STRIPE_KEYS_MISSING) {
    return NextResponse.json({ error: "Pagamento indisponível no momento." }, { status: 503 })
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 })
  const { offerId, deliveryProduct, email, requestId } = parsed.data
  const currency = parsed.data.currency.toUpperCase()

  const page = await getSalesPage(deliveryProduct).catch(() => null)
  if (!page || !page.active || !isOfferId(offerId) || !isSupportedCurrency(currency)) {
    return NextResponse.json({ error: "Oferta indisponível." }, { status: 400 })
  }

  // O valor é sempre recalculado aqui a partir do banco: o navegador nunca define o preço.
  const rates = await getRates()
  const country = (request.headers.get("x-vercel-ip-country") ?? "").toUpperCase()
  const { minor } = resolveOffer(page, offerId, currency, rates, country)

  try {
    const intent = await getStripe().paymentIntents.create(
      {
        amount: minor,
        currency: currency.toLowerCase(),
        automatic_payment_methods: { enabled: true },
        ...(email ? { receipt_email: email } : {}),
        description: `In Priv · ${offerId}`,
        metadata: {
          source: "inpriv",
          flow: "intent",
          offerId,
          deliveryProduct,
          country,
          ref: refFromRequest(request) ?? "",
          email: email ?? "",
          amountUsd: minorToUsd(minor, currency, rates).toFixed(2),
        },
      },
      { idempotencyKey: `inpriv-${requestId}` },
    )
    return NextResponse.json({ clientSecret: intent.client_secret, id: intent.id })
  } catch (error) {
    console.error("[checkout-intent] falha ao criar pagamento", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível iniciar o pagamento." }, { status: 502 })
  }
}
