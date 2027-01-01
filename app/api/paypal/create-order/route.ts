import { NextResponse } from "next/server"
import { z } from "zod"
import { refFromRequest } from "@/lib/admin/ref"
import { getSalesPage } from "@/lib/admin/store"
import { pagePath } from "@/lib/admin/types"
import { isSupportedCurrency } from "@/lib/pricing/currencies"
import { getRates } from "@/lib/pricing/rates"
import { isOfferId, minorToUsd, resolveOffer } from "@/lib/pricing/resolve"
import { createPaypalOrder, PAYPAL_CURRENCIES, paypalConfigured } from "@/lib/paypal/server"

const bodySchema = z.object({
  offerId: z.string(),
  currency: z.string(),
  locale: z.enum(["en", "es", "pt", "hi", "zh"]).optional(),
  deliveryProduct: z.string().regex(/^[a-z0-9-]{2,60}$/),
  requestId: z.string().regex(/^[a-zA-Z0-9_-]{16,100}$/),
})

const PAYPAL_LOCALES: Record<string, string> = { en: "en-US", es: "es-ES", pt: "pt-BR", zh: "zh-CN" }

// O valor é sempre recalculado aqui a partir da página salva, igual ao checkout da Stripe.
export async function POST(request: Request) {
  if (!paypalConfigured()) {
    return NextResponse.json({ error: "PayPal indisponível no momento." }, { status: 503 })
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 })
  const { offerId, deliveryProduct, locale, requestId } = parsed.data
  const requested = parsed.data.currency.toUpperCase()

  const page = await getSalesPage(deliveryProduct).catch(() => null)
  if (!page || !page.active || !isOfferId(offerId) || !isSupportedCurrency(requested)) {
    return NextResponse.json({ error: "Oferta indisponível." }, { status: 400 })
  }

  const currency = PAYPAL_CURRENCIES.has(requested) ? requested : "USD"
  const rates = await getRates()
  const country = (request.headers.get("x-vercel-ip-country") ?? "").toUpperCase().slice(0, 2)
  const { minor } = resolveOffer(page, offerId, currency, rates, country)
  if (!Number.isFinite(minor) || minor <= 0) {
    return NextResponse.json({ error: "Preço inválido." }, { status: 400 })
  }

  const origin = new URL(request.url).origin
  const amountUsd = minorToUsd(minor, currency, rates).toFixed(2)

  try {
    const order = await createPaypalOrder({
      minor,
      currency,
      customId: [offerId, deliveryProduct, country, amountUsd, refFromRequest(request) ?? ""].join("|"),
      returnUrl: `${origin}/api/paypal/return?product=${encodeURIComponent(deliveryProduct)}`,
      cancelUrl: `${origin}${pagePath(page)}?checkout=cancelled`,
      requestId: `inpriv-${requestId}`,
      locale: locale ? PAYPAL_LOCALES[locale] : undefined,
    })
    if (!order) return NextResponse.json({ error: "Não foi possível iniciar o checkout PayPal." }, { status: 502 })
    return NextResponse.json({ checkoutUrl: order.approveUrl })
  } catch (error) {
    console.error("[paypal-create-order] falha", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível iniciar o checkout PayPal." }, { status: 502 })
  }
}
