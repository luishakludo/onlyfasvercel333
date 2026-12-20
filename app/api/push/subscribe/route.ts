import { NextResponse } from "next/server"
import { z } from "zod"
import { isUiLocale } from "@/lib/i18n/ui-locale"
import { getVapidKeys } from "@/lib/monitor/push"
import { deleteCustomerDevice, platformFor, saveCustomerDevice } from "@/lib/monitor/store"

export const dynamic = "force-dynamic"

// Só aceita serviços de push dos navegadores: o endpoint é chamado pelo servidor no envio.
const PUSH_HOSTS = [
  "fcm.googleapis.com",
  "push.apple.com",
  "push.services.mozilla.com",
  "notify.windows.com",
  "push.microsoft.com",
]

function isPushEndpoint(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === "https:" && PUSH_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))
  } catch {
    return false
  }
}

const subscribeSchema = z.object({
  subscription: z.object({
    endpoint: z.string().url().max(1000),
    keys: z.object({ p256dh: z.string().min(1).max(300), auth: z.string().min(1).max(100) }),
  }),
  locale: z.string().max(5).optional(),
})

const removeSchema = z.object({ endpoint: z.string().url().max(1000) })

export async function GET() {
  try {
    const { publicKey } = await getVapidKeys()
    return NextResponse.json({ publicKey })
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const parsed = subscribeSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success || !isPushEndpoint(parsed.data.subscription.endpoint)) {
    return NextResponse.json({ error: "invalid_subscription" }, { status: 400 })
  }

  const { subscription, locale } = parsed.data
  const platform = platformFor(subscription.endpoint)
  try {
    await saveCustomerDevice({
      endpoint: subscription.endpoint,
      keys: subscription.keys,
      label: platform,
      platform,
      locale: locale && isUiLocale(locale) ? locale : "en",
      createdAt: new Date().toISOString(),
      lastOkAt: null,
      lastError: null,
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[push] customer subscribe failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "failed" }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const parsed = removeSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 })
  await deleteCustomerDevice(parsed.data.endpoint).catch(() => {})
  return NextResponse.json({ ok: true })
}
