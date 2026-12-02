import { NextResponse } from "next/server"
import { z } from "zod"
import { checkPasswordAndGetToken, PAINEL_COOKIE } from "@/lib/painel/auth"

const bodySchema = z.object({ password: z.string().min(1).max(200) })

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Digite a senha." }, { status: 400 })

  const token = await checkPasswordAndGetToken(parsed.data.password)
  if (!token) {
    await new Promise((resolve) => setTimeout(resolve, 600))
    return NextResponse.json({ error: "Senha incorreta." }, { status: 401 })
  }

  const response = NextResponse.json({ ok: true })
  response.cookies.set(PAINEL_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    partitioned: true,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  })
  return response
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(PAINEL_COOKIE, "", { httpOnly: true, secure: true, sameSite: "none", partitioned: true, path: "/", maxAge: 0 })
  return response
}
