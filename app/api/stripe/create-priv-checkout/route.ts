import { NextResponse } from "next/server"
import { z } from "zod"
import { getStripe } from "@/lib/stripe/server"
import { currencyConfig, type DisplayCurrency } from "@/lib/priv-localization"
import { DISCOUNT_PRICES_USD } from "@/lib/admin/defaults"
import { refFromRequest } from "@/lib/admin/ref"
import { getSalesPage } from "@/lib/admin/store"
import { pagePath, type OfferKey } from "@/lib/admin/types"

const requestSchema = z.object({
  offerId: z.enum([
    "priv-vip",
    "priv-basic",
    "priv-exclusive",
    "priv-vip-discount",
    "priv-basic-discount",
    "priv-exclusive-discount",
    "priv-exit-vip",
  ]),
  currency: z.enum(["USD", "BRL", "CLP", "EUR", "GBP", "INR", "MXN", "CNY"]),
  locale: z.enum(["en", "es", "pt", "hi", "zh"]).optional(),
  deliveryProduct: z.string().regex(/^[a-z0-9-]{2,40}$/),
  requestId: z.string().regex(/^[a-zA-Z0-9_-]{16,100}$/),
})

const mainOfferKeys: Record<string, OfferKey> = {
  "priv-vip": "vip",
  "priv-basic": "basic",
  "priv-exclusive": "exclusive",
}

const sameAsUsd = new Set(["USD", "EUR", "GBP"])

  const productNames: Record<string, string> = {
    "priv-vip": "Acesso a conteúdo digital",
    "priv-basic": "Acesso a conteúdo digital",
    "priv-exclusive": "Acesso a conteúdo digital",
    "priv-vip-discount": "Acesso a conteúdo digital",
    "priv-basic-discount": "Acesso a conteúdo digital",
    "priv-exclusive-discount": "Acesso a conteúdo digital",
    "priv-exit-vip": "Acesso a conteúdo digital",
  }

export async function POST(request: Request) {
  try {
    const parsed = requestSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json({ error: "Confira os dados informados." }, { status: 400 })
    }

    const { offerId, currency, locale, deliveryProduct, requestId } = parsed.data
    const page = await getSalesPage(deliveryProduct)
    if (!page || !page.active) {
      return NextResponse.json({ error: "Página não encontrada." }, { status: 404 })
    }

    const stripe = getStripe()
    const mainKey = mainOfferKeys[offerId]
    const mainPrice = mainKey ? page.prices[mainKey] : undefined
    const basePriceUsd = mainPrice ? mainPrice.usd : DISCOUNT_PRICES_USD[offerId]
    const fixedMainPrice = mainPrice
      ? currency === "BRL" ? mainPrice.brl : sameAsUsd.has(currency) ? mainPrice.usd : undefined
      : undefined
    const amount = currency === "CLP"
      ? Math.round(basePriceUsd * currencyConfig.CLP.rate)
      : fixedMainPrice !== undefined
        ? Math.round(fixedMainPrice * 100)
        : Math.round(basePriceUsd * currencyConfig[currency as DisplayCurrency].rate * 100)
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Preço inválido." }, { status: 400 })
    }
    const checkoutLocale = locale && locale !== "hi" ? locale : "auto"
    const origin = new URL(request.url).origin
    const country = (request.headers.get("x-vercel-ip-country") ?? "").toUpperCase().slice(0, 2)
    const metadata = { offerId, deliveryProduct, country, ref: refFromRequest(request) ?? "" }
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{
        quantity: 1,
        price_data: {
          currency: currency.toLowerCase(),
          unit_amount: amount,
          product_data: { name: productNames[offerId] },
        },
      }],
      success_url: `${origin}/entrega?product=${deliveryProduct}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${pagePath(page)}?checkout=cancelled`,
      locale: checkoutLocale,
      metadata,
      payment_intent_data: { metadata },
    }, { idempotencyKey: `priv-checkout-${requestId}` })

    if (!session.url) {
      return NextResponse.json({ error: "A Stripe não retornou a URL do checkout." }, { status: 502 })
    }

    return NextResponse.json({ checkoutUrl: session.url })
  } catch (error) {
    console.error("[stripe-priv-checkout] error", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível iniciar o checkout Stripe." }, { status: 500 })
  }
}
