import { NextResponse } from "next/server"
import { z } from "zod"
import { isAdminAuthed } from "@/lib/admin/auth"
import { sendPushToDevices } from "@/lib/monitor/push"
import { addLog } from "@/lib/monitor/store"

export const dynamic = "force-dynamic"

const bodySchema = z.object({ endpoint: z.string().max(1000).optional() })

export async function POST(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})))
  const endpoint = parsed.success ? parsed.data.endpoint : undefined

  try {
    const result = await sendPushToDevices(
      {
        title: "Notificação de teste",
        body: "Tudo certo! Este aparelho vai receber os alertas de leads.",
        url: "/admin/monitoramento",
        tag: "lead-alert-test",
      },
      new URL(request.url).origin,
      endpoint,
    )
    await addLog({
      kind: "push",
      message: `Teste enviado: ${result.delivered} de ${result.devices} dispositivo(s) receberam.`,
    })
    if (result.devices === 0) {
      return NextResponse.json({ error: "Nenhum dispositivo conectado. Ative as notificações primeiro." }, { status: 409 })
    }
    return NextResponse.json({ ok: result.delivered > 0, ...result })
  } catch (error) {
    console.error("[monitor] test push failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível enviar o teste." }, { status: 500 })
  }
}
