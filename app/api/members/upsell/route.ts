import { NextResponse } from "next/server"
import { accountIdFromRequest } from "@/lib/members/auth"
import { membersConfigured } from "@/lib/members/db"
import { verifyPaidRef } from "@/lib/members/entitlements"
import { membersFailure } from "@/lib/members/http"
import { eligibleOffers } from "@/lib/members/upsell"

export const dynamic = "force-dynamic"

// Ofertas exibidas na tela de entrega, depois que o pagamento foi confirmado na Stripe.
export async function GET(request: Request) {
  const ref = new URL(request.url).searchParams.get("ref") ?? ""
  if (!membersConfigured()) return NextResponse.json({ offers: [] })
  try {
    const grant = await verifyPaidRef(ref)
    if (!grant) return NextResponse.json({ offers: [] })
    const accountId = (await accountIdFromRequest(request)) ?? grant.accountId ?? null
    const offers = await eligibleOffers(grant, accountId)
    return NextResponse.json({ offers: offers.map((entry) => entry.view) })
  } catch (error) {
    return membersFailure(error, "upsell")
  }
}
