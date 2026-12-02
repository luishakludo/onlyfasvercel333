import { NextResponse } from "next/server"
import { z } from "zod"
import { getAdminConfig, recordEvent } from "@/lib/admin/store"

const bodySchema = z.object({
  type: z.enum(["view", "click", "checkout"]),
  target: z.string().max(60),
  offer: z.string().max(40).optional(),
})

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 })

  const config = await getAdminConfig()
  if (!config.pages.some((p) => p.slug === parsed.data.target)) {
    return NextResponse.json({ ok: false }, { status: 404 })
  }

  const raw = (request.headers.get("x-vercel-ip-country") ?? "").trim().toUpperCase()
  const country = /^[A-Z]{2}$/.test(raw) ? raw : ""

  await recordEvent({ ...parsed.data, kind: "page", country })
  return NextResponse.json({ ok: true })
}
