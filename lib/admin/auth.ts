import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { getServerSupabase } from "@/lib/supabase/server"

export const ADMIN_COOKIE = "admin_session"
const DEFAULT_ADMIN_PASSWORD = "151515"
const LEGACY_ADMIN_PASSWORD = "16102812"

async function getAdminPassword() {
  const { data } = await getServerSupabase().from("settings").select("value").eq("key", "admin_password").maybeSingle()
  const value = ((data?.value as string | undefined) ?? "").trim()
  return !value || value === LEGACY_ADMIN_PASSWORD ? DEFAULT_ADMIN_PASSWORD : value
}

function tokenFor(password: string) {
  return createHmac("sha256", password).update("admin-session-v1").digest("hex")
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

export async function checkPasswordAndGetToken(password: string) {
  const real = await getAdminPassword()
  return safeEqual(password.trim(), real) ? tokenFor(real) : null
}

/** Token da sessão do painel (o mesmo do cookie), só se ele for válido. Usado para provar ao banco que é o admin. */
export async function adminSessionToken() {
  const store = await cookies()
  const token = store.get(ADMIN_COOKIE)?.value
  if (!token) return null
  try {
    return safeEqual(token, tokenFor(await getAdminPassword())) ? token : null
  } catch {
    return null
  }
}

export async function isAdminAuthed() {
  const store = await cookies()
  const token = store.get(ADMIN_COOKIE)?.value
  if (!token) return false
  try {
    return safeEqual(token, tokenFor(await getAdminPassword()))
  } catch {
    return false
  }
}
