import { createHash } from "node:crypto"
import { isIP } from "node:net"
import { NextResponse } from "next/server"
import { z } from "zod"
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  checkPasswordAndGetToken,
  isAdminPasswordConfigured,
} from "@/lib/admin/auth"

const bodySchema = z.object({ password: z.string().min(1).max(200) }).strict()
const FAILURE_WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES_PER_WINDOW = 5
const MAX_TRACKED_CLIENTS = 5000

type FailureBucket = { startedAt: number; failures: number; lastBlockedLogAt: number }
const failuresByClient = new Map<string, FailureBucket>()

function clientFingerprint(request: Request) {
  const forwardedIp = request.headers.get("x-real-ip")?.trim() ?? ""
  const ip = isIP(forwardedIp) ? forwardedIp : "unknown"
  return createHash("sha256").update(ip).digest("hex").slice(0, 16)
}

function getActiveBucket(fingerprint: string, now: number) {
  let bucket = failuresByClient.get(fingerprint)
  if (!bucket || now - bucket.startedAt >= FAILURE_WINDOW_MS) {
    bucket = { startedAt: now, failures: 0, lastBlockedLogAt: 0 }
    failuresByClient.set(fingerprint, bucket)
  }
  return bucket
}

function hasTrackingCapacity(now: number, fingerprint: string) {
  for (const [key, bucket] of failuresByClient) {
    if (now - bucket.startedAt >= FAILURE_WINDOW_MS) failuresByClient.delete(key)
  }
  return failuresByClient.has(fingerprint) || failuresByClient.size < MAX_TRACKED_CLIENTS
}

async function readBoundedBody(request: Request) {
  const declaredLength = Number(request.headers.get("content-length"))
  if (Number.isFinite(declaredLength) && declaredLength > 4096) return null
  if (!request.body) return ""

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > 4096) {
        await reader.cancel().catch(() => undefined)
        return null
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }

  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return new TextDecoder().decode(bytes)
}

function noStoreJson(body: Record<string, unknown>, status: number, headers?: HeadersInit) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  })
}

function clearLegacyCookie(response: NextResponse) {
  response.cookies.set("admin_session", "", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    partitioned: true,
    path: "/",
    maxAge: 0,
  })
}

function recordFailure(fingerprint: string, reason: string) {
  const now = Date.now()
  const bucket = getActiveBucket(fingerprint, now)
  bucket.failures += 1
  console.warn("[admin] login attempt rejected", {
    client: fingerprint,
    failures: bucket.failures,
    reason,
  })
  return bucket
}

export async function POST(request: Request) {
  const fingerprint = clientFingerprint(request)
  const now = Date.now()
  if (!hasTrackingCapacity(now, fingerprint)) {
    console.warn("[admin] login rate limiter at capacity", { client: fingerprint })
    return noStoreJson({ error: "Não foi possível autenticar." }, 429, { "Retry-After": "900" })
  }

  const bucket = getActiveBucket(fingerprint, now)
  if (bucket.failures >= MAX_FAILURES_PER_WINDOW) {
    if (now - bucket.lastBlockedLogAt >= 60_000) {
      bucket.lastBlockedLogAt = now
      console.warn("[admin] login rate limit reached", { client: fingerprint })
    }
    const retryAfter = Math.max(1, Math.ceil((bucket.startedAt + FAILURE_WINDOW_MS - now) / 1000))
    return noStoreJson({ error: "Não foi possível autenticar." }, 429, { "Retry-After": String(retryAfter) })
  }

  const rawBody = await readBoundedBody(request).catch(() => null)
  if (rawBody === null) {
    recordFailure(fingerprint, "request_too_large")
    return noStoreJson({ error: "Requisição inválida." }, 400)
  }

  let body: unknown = null
  try {
    body = JSON.parse(rawBody)
  } catch {
    recordFailure(fingerprint, "invalid_json")
    return noStoreJson({ error: "Requisição inválida." }, 400)
  }

  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) {
    recordFailure(fingerprint, "invalid_payload")
    return noStoreJson({ error: "Requisição inválida." }, 400)
  }

  if (!isAdminPasswordConfigured()) {
    recordFailure(fingerprint, "authentication_unavailable")
    return noStoreJson({ error: "Não foi possível autenticar." }, 401)
  }

  const token = await checkPasswordAndGetToken(parsed.data.password)
  if (!token) {
    recordFailure(fingerprint, "invalid_credentials")
    return noStoreJson({ error: "Não foi possível autenticar." }, 401)
  }

  failuresByClient.delete(fingerprint)
  const response = noStoreJson({ ok: true }, 200)
  response.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  })
  clearLegacyCookie(response)
  return response
}

export async function DELETE() {
  const response = noStoreJson({ ok: true }, 200)
  response.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  })
  clearLegacyCookie(response)
  return response
}
