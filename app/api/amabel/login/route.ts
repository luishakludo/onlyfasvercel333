import { NextResponse } from "next/server"
import { z } from "zod"
import { AMABEL_COOKIE, checkAmabelPassword } from "@/lib/amabel/auth"

const bodySchema = z.object({ password: z.string().min(1).max(200) })

const cookieBase = { httpOnly: true, secure: true, sameSite: "none", partitioned: true, path: "/" } as const

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Digite a senha." }, { status: 400 })

  const token = checkAmabelPassword(parsed.data.password)
  if (!token) {
    await new Promise((resolve) => setTimeout(resolve, 600))
    return NextResponse.json({ error: "Senha incorreta." }, { status: 401 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(AMABEL_COOKIE, token, { ...cookieBase, maxAge: 60 * 60 * 24 * 30 })
  return response
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(AMABEL_COOKIE, "", { ...cookieBase, maxAge: 0 })
  return response
}
