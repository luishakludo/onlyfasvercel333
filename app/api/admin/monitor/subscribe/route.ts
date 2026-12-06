import { NextResponse } from "next/server"
import { z } from "zod"
import { isAdminAuthed } from "@/lib/admin/auth"
import { addLog, deleteDevice, platformFor, saveDevice } from "@/lib/monitor/store"

export const dynamic = "force-dynamic"

const subscribeSchema = z.object({
  subscription: z.object({
    endpoint: z.string().url().max(1000),
    keys: z.object({ p256dh: z.string().min(1).max(300), auth: z.string().min(1).max(100) }),
  }),
  label: z.string().trim().max(60).optional(),
})

const removeSchema = z.object({ endpoint: z.string().max(1000).optional(), id: z.string().max(60).optional() })

export async function POST(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })

  const parsed = subscribeSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success || !parsed.data.subscription.endpoint.startsWith("https://")) {
    return NextResponse.json({ error: "Inscrição inválida." }, { status: 400 })
  }

  const { subscription, label } = parsed.data
  const platform = platformFor(subscription.endpoint)
  try {
    await saveDevice({
      endpoint: subscription.endpoint,
      keys: subscription.keys,
      label: label || platform,
      platform,
      createdAt: new Date().toISOString(),
      lastOkAt: null,
      lastError: null,
    })
    await addLog({ kind: "info", message: `Dispositivo conectado: ${label || platform}.` })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[monitor] subscribe failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível conectar o dispositivo." }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })

  const parsed = removeSchema.safeParse(await request.json().catch(() => null))
  const target = parsed.success ? parsed.data.endpoint ?? parsed.data.id : null
  if (!target) return NextResponse.json({ error: "Dispositivo inválido." }, { status: 400 })

  try {
    await deleteDevice(target)
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[monitor] unsubscribe failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível remover o dispositivo." }, { status: 500 })
  }
}
