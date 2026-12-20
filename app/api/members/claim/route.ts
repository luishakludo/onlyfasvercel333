import { NextResponse } from "next/server"
import { z } from "zod"
import { accountIdFromToken, bearerToken } from "@/lib/members/auth"
import { claimRef } from "@/lib/members/entitlements"
import { membersFailure, unauthorized } from "@/lib/members/http"
import { getServerSupabase } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

const bodySchema = z.object({ ref: z.string().regex(/^((cs|pi)_[A-Za-z0-9_]{10,200}|[A-Z0-9]{10,40})$/) })

async function usernameFromToken(token: string) {
  const { data } = await getServerSupabase().rpc("inpriv_me", { p_token: token })
  const username = data && typeof data === "object" ? (data as { username?: unknown }).username : null
  return typeof username === "string" ? username : null
}

// Vincula uma compra já paga (confirmada na Stripe) à conta que está logada.
export async function POST(request: Request) {
  const token = bearerToken(request)
  const accountId = await accountIdFromToken(token)
  if (!token || !accountId) return unauthorized()
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Compra inválida." }, { status: 400 })
  try {
    const result = await claimRef(parsed.data.ref, accountId, await usernameFromToken(token))
    if (result.ok) return NextResponse.json({ slug: result.slug })
    const messages = {
      not_paid: "Ainda não confirmamos esse pagamento.",
      taken: "Essa compra já está vinculada a outra conta.",
      forbidden: "Essa compra pertence a outra conta.",
    } as const
    return NextResponse.json({ error: messages[result.reason], reason: result.reason }, { status: result.reason === "not_paid" ? 402 : 409 })
  } catch (error) {
    return membersFailure(error, "claim")
  }
}
