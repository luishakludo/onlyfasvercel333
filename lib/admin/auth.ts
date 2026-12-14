import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"

export const ADMIN_COOKIE = "admin_session_v2"
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 8
const SESSION_VERSION = "admin-session-v2"
const MIN_ADMIN_PASSWORD_LENGTH = 16
const MAX_ADMIN_PASSWORD_LENGTH = 200

function getConfiguredAdminPassword() {
  const password = process.env.ADMIN_PASSWORD
  if (
    !password ||
    password.length < MIN_ADMIN_PASSWORD_LENGTH ||
    password.length > MAX_ADMIN_PASSWORD_LENGTH ||
    password.trim() !== password
  ) {
    return null
  }
  return password
}

export function isAdminPasswordConfigured() {
  return getConfiguredAdminPassword() !== null
}

function safeEqual(a: string, b: string) {
  const left = createHmac("sha256", "admin-compare").update(a).digest()
  const right = createHmac("sha256", "admin-compare").update(b).digest()
  return timingSafeEqual(left, right)
}

function signatureFor(payload: string, secret: string) {
  return createHmac("sha256", secret).update(`${SESSION_VERSION}:${payload}`).digest("base64url")
}

function createSessionToken(secret: string) {
  const issuedAt = Math.floor(Date.now() / 1000)
  const expiresAt = issuedAt + ADMIN_SESSION_TTL_SECONDS
  const nonce = randomBytes(16).toString("base64url")
  const payload = `${issuedAt}.${expiresAt}.${nonce}`
  return `${payload}.${signatureFor(payload, secret)}`
}

export function isValidAdminSessionToken(
  token: string,
  secret: string,
  now = Math.floor(Date.now() / 1000),
) {
  if (token.length > 160) return false
  const match = /^(\d{10})\.(\d{10})\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/.exec(token)
  if (!match) return false

  const [, issuedAtText, expiresAtText, nonce, signature] = match
  const issuedAt = Number(issuedAtText)
  const expiresAt = Number(expiresAtText)
  const payload = `${issuedAtText}.${expiresAtText}.${nonce}`

  if (
    !Number.isSafeInteger(issuedAt) ||
    !Number.isSafeInteger(expiresAt) ||
    issuedAt > now + 60 ||
    expiresAt <= now ||
    expiresAt - issuedAt > ADMIN_SESSION_TTL_SECONDS ||
    now - issuedAt > ADMIN_SESSION_TTL_SECONDS
  ) {
    return false
  }

  return safeEqual(signature, signatureFor(payload, secret))
}

export async function checkPasswordAndGetToken(password: string) {
  const configuredPassword = getConfiguredAdminPassword()
  if (!configuredPassword || password.length > MAX_ADMIN_PASSWORD_LENGTH) return null
  return safeEqual(password, configuredPassword) ? createSessionToken(configuredPassword) : null
}

export async function isAdminAuthed() {
  try {
    const secret = getConfiguredAdminPassword()
    if (!secret) return false
    const store = await cookies()
    const token = store.get(ADMIN_COOKIE)?.value
    return token ? isValidAdminSessionToken(token, secret) : false
  } catch {
    return false
  }
}
