import { NextResponse } from "next/server"
import { z } from "zod"
import { adminSessionToken } from "@/lib/admin/auth"
import { linkAccountToPage, listAccountsForAdmin, unlinkAccountFromPage } from "@/lib/members/entitlements"
import { membersFailure, unauthorized } from "@/lib/members/http"
import { PLANS } from "@/lib/members/types"

export const dynamic = "force-dynamic"

const accountId = z.string().uuid()
const pageSlug = z.string().regex(/^[a-z0-9-]{2,60}$/)
const linkBody = z.object({ accountId, pageSlug, plan: z.enum(PLANS) })
const unlinkBody = z.object({ accountId, pageSlug })

const invalid = () => NextResponse.json({ error: "Pedido inválido." }, { status: 400 })

export async function GET() {
  const token = await adminSessionToken()
  if (!token) return unauthorized()
  try {
    return NextResponse.json(await listAccountsForAdmin(token))
  } catch (error) {
    return membersFailure(error, "admin-accounts")
  }
}

export async function POST(request: Request) {
  const token = await adminSessionToken()
  if (!token) return unauthorized()
  const parsed = linkBody.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return invalid()
  try {
    const result = await linkAccountToPage(token, parsed.data.accountId, parsed.data.pageSlug, parsed.data.plan)
    if (!result.ok) {
      const error = result.reason === "page_not_found" ? "Essa modelo não existe." : "Essa conta não foi encontrada."
      return NextResponse.json({ error }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    return membersFailure(error, "admin-accounts-link")
  }
}

export async function DELETE(request: Request) {
  const token = await adminSessionToken()
  if (!token) return unauthorized()
  const parsed = unlinkBody.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return invalid()
  try {
    await unlinkAccountFromPage(parsed.data.accountId, parsed.data.pageSlug)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return membersFailure(error, "admin-accounts-unlink")
  }
}
