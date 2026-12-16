import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import { recordEvent } from "@/lib/admin/store"

export const dynamic = "force-dynamic"

const payloadSchema = z.object({
  event: z.string().optional(),
  data: z.object({
    transaction: z.object({
      id: z.union([z.string(), z.number()]).transform(String),
      status: z.string().optional(),
      amount: z.coerce.number().positive(),
      currency: z.string().optional(),
      plan_name: z.string().nullish(),
      paid_at: z.string().nullish(),
      created_at: z.string().nullish(),
    }),
  }),
})

function secretMatches(request: Request) {
  const expected = process.env.SHARK_WEBHOOK_SECRET
  if (!expected) return true

  const url = new URL(request.url)
  const header = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "")
  const provided = url.searchParams.get("token") ?? request.headers.get("x-webhook-secret") ?? header ?? ""

  const left = Buffer.from(provided)
  const right = Buffer.from(expected)
  return left.length === right.length && timingSafeEqual(left, right)
}

function validDate(value?: string | null) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export async function GET() {
  return NextResponse.json({ ok: true, endpoint: "webhookshark" })
}

export async function POST(request: Request) {
  if (!secretMatches(request)) return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 })

  const parsed = payloadSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false, error: "invalid payload" }, { status: 400 })

  const { event, data } = parsed.data
  const { transaction } = data

  const approved = (event ?? "payment_approved") === "payment_approved" && (transaction.status ?? "paid") === "paid"
  if (!approved) return NextResponse.json({ ok: true, ignored: true })

  const paidAt = validDate(transaction.paid_at) ?? validDate(transaction.created_at) ?? new Date().toISOString()

  // The transaction id makes retries idempotent: the same sale is never counted twice.
  const saved = await recordEvent(
    {
      t: paidAt,
      type: "sale",
      kind: "page",
      target: "shark",
      source: "shark",
      offer: transaction.plan_name ?? "Shark",
      amount: transaction.amount,
      currency: (transaction.currency ?? "BRL").toUpperCase(),
      country: "BR",
    },
    `shark-${transaction.id}`.slice(0, 80),
  )

  // A non-2xx response makes the gateway retry, so a failed database write never loses the sale.
  if (!saved) return NextResponse.json({ ok: false, error: "save failed" }, { status: 500 })

  return NextResponse.json({ ok: true })
}
