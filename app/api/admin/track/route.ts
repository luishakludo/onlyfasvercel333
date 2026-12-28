import { NextResponse } from "next/server"
import { z } from "zod"
import { refFromRequest } from "@/lib/admin/ref"
import { getAdminConfig, recordEvent } from "@/lib/admin/store"

const bodySchema = z.object({
  type: z.enum(["view", "click", "checkout", "back", "popup_close", "downsell_view", "downsell_close", "payment_failed"]),
  target: z.string().max(60),
  offer: z.string().max(40).optional(),
  reason: z
    .string()
    .regex(/^[a-z0-9_]{1,40}$/i)
    .optional(),
  vid: z
    .string()
    .regex(/^[a-z0-9-]{8,40}$/i)
    .optional(),
})

// "back" can fire from any landing page, so it only needs a safe path-like target.
const backTargetPattern = /^[a-z0-9][a-z0-9/_-]{0,59}$/i

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 })

  if (parsed.data.type === "back") {
    if (!backTargetPattern.test(parsed.data.target)) return NextResponse.json({ ok: false }, { status: 400 })
  } else {
    const config = await getAdminConfig()
    if (!config.pages.some((p) => p.slug === parsed.data.target)) {
      return NextResponse.json({ ok: false }, { status: 404 })
    }
  }

  const raw = (request.headers.get("x-vercel-ip-country") ?? "").trim().toUpperCase()
  const country = /^[A-Z]{2}$/.test(raw) ? raw : ""

  await recordEvent({
    type: parsed.data.type,
    target: parsed.data.target,
    offer: parsed.data.offer,
    reason: parsed.data.reason,
    vid: parsed.data.vid,
    ref: refFromRequest(request),
    kind: "page",
    country,
  })
  return NextResponse.json({ ok: true })
}
