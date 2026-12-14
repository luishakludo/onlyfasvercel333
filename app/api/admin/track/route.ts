import { isIP } from "node:net"
import { NextResponse } from "next/server"
import { z } from "zod"
import { getAdminConfig, recordEvent } from "@/lib/admin/store"

const MAX_BODY_BYTES = 2048
const RATE_WINDOW_MS = 60_000
const IP_LIMIT = 60
const VISITOR_LIMIT = 30
const MAX_RATE_BUCKETS = 10_000

const bodySchema = z.object({
  type: z.enum(["view", "click", "checkout", "back", "popup_close", "downsell_view", "downsell_close"]),
  target: z.string().min(1).max(60),
  offer: z.string().regex(/^[a-z0-9_-]{1,40}$/i).optional(),
  vid: z.string().regex(/^[a-z0-9-]{8,40}$/i).optional(),
  eventId: z.string().uuid().optional(),
  eventAt: z.string().datetime().optional(),
}).strict().refine((body) => Boolean(body.eventId) === Boolean(body.eventAt), {
  message: "eventId and eventAt must be provided together",
})

const pageTargetPattern = /^[a-z0-9][a-z0-9_-]{0,59}$/i
const backTargetPattern = /^[a-z0-9][a-z0-9/_-]{0,59}$/i

type Bucket = { startedAt: number; count: number }
const rateBuckets = new Map<string, Bucket>()

function consumeLimit(key: string, limit: number, now = Date.now()) {
  let bucket = rateBuckets.get(key)
  if (!bucket) {
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      for (const [bucketKey, value] of rateBuckets) {
        if (now - value.startedAt >= RATE_WINDOW_MS) rateBuckets.delete(bucketKey)
      }
      if (rateBuckets.size >= MAX_RATE_BUCKETS) return false
    }
    bucket = { startedAt: now, count: 0 }
    rateBuckets.set(key, bucket)
  } else if (now - bucket.startedAt >= RATE_WINDOW_MS) {
    bucket.startedAt = now
    bucket.count = 0
  }
  bucket.count += 1
  return bucket.count <= limit
}

function clientIp(request: Request) {
  const candidate = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim()
  return candidate && isIP(candidate) ? candidate : "unknown"
}

async function readBoundedBody(request: Request): Promise<string | null> {
  const length = Number(request.headers.get("content-length"))
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) return null
  if (!request.body) return null

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_BODY_BYTES) {
        await reader.cancel()
        return null
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  return new TextDecoder().decode(Buffer.concat(chunks))
}

function reject(status: number, reason: string, details?: Record<string, unknown>) {
  console.warn("[tracking] request rejected", { reason, ...details })
  return NextResponse.json({ ok: false }, { status })
}

export async function POST(request: Request) {
  const ip = clientIp(request)
  if (!consumeLimit(`ip:${ip}`, IP_LIMIT)) {
    return reject(429, "ip_rate_limit", { ip: ip === "unknown" ? "unknown" : "present" })
  }

  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return reject(415, "unsupported_content_type")
  }

  const body = await readBoundedBody(request).catch(() => null)
  if (body === null) return reject(413, "body_too_large_or_unreadable")

  let json: unknown
  try {
    json = JSON.parse(body)
  } catch {
    return reject(400, "invalid_json")
  }

  const parsed = bodySchema.safeParse(json)
  if (!parsed.success) return reject(400, "invalid_payload")
  if (parsed.data.eventAt && Math.abs(Date.now() - Date.parse(parsed.data.eventAt)) > 5 * 60_000) {
    return reject(400, "event_timestamp_out_of_range")
  }

  if (parsed.data.vid && !consumeLimit(`vid:${parsed.data.vid}`, VISITOR_LIMIT)) {
    return reject(429, "visitor_rate_limit", { type: parsed.data.type })
  }

  if (parsed.data.type === "back") {
    if (!backTargetPattern.test(parsed.data.target)) return reject(400, "invalid_back_target")
  } else {
    if (!pageTargetPattern.test(parsed.data.target)) return reject(400, "invalid_page_target")
    const config = await getAdminConfig()
    if (!config.pages.some((page) => page.slug === parsed.data.target)) return reject(404, "unknown_page")
  }

  const raw = (request.headers.get("x-vercel-ip-country") ?? "").trim().toUpperCase()
  const country = /^[A-Z]{2}$/.test(raw) ? raw : ""
  const saved = await recordEvent({
    t: parsed.data.eventAt,
    type: parsed.data.type,
    target: parsed.data.target,
    offer: parsed.data.offer,
    vid: parsed.data.vid,
    kind: "page",
    country,
  }, parsed.data.eventId ? `track:${parsed.data.eventId}` : undefined, Boolean(parsed.data.eventId))

  if (!saved) return NextResponse.json({ ok: false }, { status: 503 })
  return NextResponse.json({ ok: true })
}
