import { NextResponse } from "next/server"
import { accountIdFromRequest } from "@/lib/members/auth"
import { membersConfigured } from "@/lib/members/db"
import { getMemberFeed } from "@/lib/members/entitlements"
import { membersFailure } from "@/lib/members/http"

export const dynamic = "force-dynamic"

// Postagens das modelos que o cliente assina. Sem sessão ou sem área de membros ativa, o feed segue sem elas.
export async function GET(request: Request) {
  if (!membersConfigured()) return NextResponse.json({ posts: [] })
  const accountId = await accountIdFromRequest(request)
  if (!accountId) return NextResponse.json({ posts: [] })
  try {
    return NextResponse.json({ posts: await getMemberFeed(accountId) }, { headers: { "Cache-Control": "private, no-store" } })
  } catch (error) {
    return membersFailure(error, "feed")
  }
}
