import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"

// Área separada do painel admin: cookie, senha e rotas próprios.
export const AMABEL_COOKIE = "amabel_session"
export const AMABEL_PAGE_SLUG = "page5"
export const AMABEL_LINK_SLUG = "livia1"

// Senha fixa no código (decisão do dono: painel de baixo risco). Para trocar, edite aqui.
const AMABEL_PASSWORD = "1234"

function getPassword() {
  return AMABEL_PASSWORD
}

function tokenFor(password: string) {
  return createHmac("sha256", password).update("amabel-session-v1").digest("hex")
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

export function checkAmabelPassword(password: string) {
  const real = getPassword()
  if (!real) return null
  return safeEqual(password.trim(), real) ? tokenFor(real) : null
}

export async function isAmabelAuthed() {
  const real = getPassword()
  if (!real) return false
  const token = (await cookies()).get(AMABEL_COOKIE)?.value
  return Boolean(token) && safeEqual(token as string, tokenFor(real))
}
