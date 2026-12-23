import { NextResponse } from "next/server"
import { z } from "zod"
import { getSalesPage } from "@/lib/admin/store"
import { pagePath } from "@/lib/admin/types"
import { toMinor } from "@/lib/pricing/currencies"
import { getStripe } from "@/lib/stripe/server"
import { accountIdFromRequest } from "@/lib/members/auth"
import { membersConfigured } from "@/lib/members/db"
import { verifyPaidRef } from "@/lib/members/entitlements"
import { membersFailure } from "@/lib/members/http"
import { eligibleOffers } from "@/lib/members/upsell"

export const dynamic = "force-dynamic"

const bodySchema = z.object({
  ref: z.string().regex(/^(cs|pi)_[A-Za-z0-9_]{10,200}$/),
  offerId: z.string().min(1).max(40),
  requestId: z.string().regex(/^[a-zA-Z0-9_-]{16,100}$/),
})

// O preço e o plano vêm da oferta salva no painel, nunca do navegador: o cliente só escolhe qual oferta aceitar.
export async function POST(request: Request) {
  if (!membersConfigured()) return NextResponse.json({ error: "Ofertas indisponíveis." }, { status: 503 })
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Pedido inválido." }, { status: 400 })

  try {
    const grant = await verifyPaidRef(parsed.data.ref)
    if (!grant) return NextResponse.json({ error: "Pagamento original não confirmado." }, { status: 402 })
    const accountId = (await accountIdFromRequest(request)) ?? grant.accountId ?? null
    const match = (await eligibleOffers(grant, accountId)).find((entry) => entry.offer.id === parsed.data.offerId)
    if (!match) return NextResponse.json({ error: "Essa oferta não está mais disponível." }, { status: 404 })

    const { offer, view } = match
    const target = await getSalesPage(offer.targetPage)
    if (!target) return NextResponse.json({ error: "Página da oferta não encontrada." }, { status: 404 })

    const origin = new URL(request.url).origin
    const source = await getSalesPage(grant.pageSlug)
    const backTo = parsed.data.ref.startsWith("cs_")
      ? `${origin}/entrega?product=${grant.pageSlug}&session_id=${parsed.data.ref}&upsell=1`
      : `${origin}${source ? pagePath(source) : "/"}`
    const metadata = {
      source: "inpriv",
      offerId: `priv-${offer.plan}`,
      deliveryProduct: offer.targetPage,
      upsellOffer: offer.id,
      country: (request.headers.get("x-vercel-ip-country") ?? "").toUpperCase().slice(0, 2),
      ...(accountId ? { accountId } : {}),
    }

    const session = await getStripe().checkout.sessions.create(
      {
        mode: "payment",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: view.currency.toLowerCase(),
              unit_amount: toMinor(view.price, view.currency),
              product_data: { name: "Acesso a conteúdo digital" },
            },
          },
        ],
        success_url: `${origin}/entrega?product=${offer.targetPage}&session_id={CHECKOUT_SESSION_ID}&upsell=1`,
        cancel_url: backTo,
        metadata,
        payment_intent_data: { metadata },
      },
      { idempotencyKey: `upsell-${parsed.data.requestId}` },
    )
    if (!session.url) return NextResponse.json({ error: "A Stripe não retornou a URL do checkout." }, { status: 502 })
    return NextResponse.json({ url: session.url })
  } catch (error) {
    return membersFailure(error, "upsell-checkout")
  }
}
