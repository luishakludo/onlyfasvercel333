import { NextResponse } from "next/server"
import { accountIdFromRequest } from "@/lib/members/auth"
import { cancelSubscription } from "@/lib/members/entitlements"
import { membersFailure, unauthorized } from "@/lib/members/http"

export const dynamic = "force-dynamic"

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const accountId = await accountIdFromRequest(request)
  if (!accountId) return unauthorized()
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) return NextResponse.json({ error: "Assinatura não encontrada." }, { status: 404 })
  try {
    const result = await cancelSubscription(accountId, slug)
    if (!result.ok) {
      return NextResponse.json(
        { error: result.reason === "not_found" ? "Essa assinatura já está cancelada." : "Não foi possível cancelar agora. Tente novamente." },
        { status: result.reason === "not_found" ? 404 : 502 },
      )
    }
    return NextResponse.json(result)
  } catch (error) {
    return membersFailure(error, "cancel")
  }
}
