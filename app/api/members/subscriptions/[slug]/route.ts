import { NextResponse } from "next/server"
import { accountIdFromRequest } from "@/lib/members/auth"
import { getSubscriptionContent } from "@/lib/members/entitlements"
import { membersFailure, unauthorized } from "@/lib/members/http"

export const dynamic = "force-dynamic"

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const accountId = await accountIdFromRequest(request)
  if (!accountId) return unauthorized()
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) return NextResponse.json({ error: "Assinatura não encontrada." }, { status: 404 })
  try {
    const content = await getSubscriptionContent(accountId, slug)
    if (!content) return NextResponse.json({ error: "Assinatura não encontrada." }, { status: 404 })
    return NextResponse.json(content, { headers: { "Cache-Control": "private, no-store" } })
  } catch (error) {
    return membersFailure(error, "content")
  }
}
