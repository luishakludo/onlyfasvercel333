import { NextResponse } from "next/server"
import { z } from "zod"
import { isAdminAuthed } from "@/lib/admin/auth"
import { buildSnapshot } from "@/lib/monitor/check"
import { addLog, getMonitorConfig, normalizeConfig, resetMonitorState, saveMonitorConfig } from "@/lib/monitor/store"
import { RESEND_OPTIONS, THRESHOLD_OPTIONS } from "@/lib/monitor/types"

export const dynamic = "force-dynamic"

const configSchema = z.object({
  enabled: z.boolean(),
  thresholdMinutes: z.number().refine((v) => (THRESHOLD_OPTIONS as readonly number[]).includes(v)),
  resendMinutes: z.number().refine((v) => (RESEND_OPTIONS as readonly number[]).includes(v)),
  pushEnabled: z.boolean(),
  leadEvent: z.enum(["view", "click", "checkout"]),
  mode: z.enum(["all", "selected"]),
  slugs: z.array(z.string().max(80)).max(200),
})

export async function GET() {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })
  try {
    return NextResponse.json(await buildSnapshot(), { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("[monitor] snapshot failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível carregar o monitoramento." }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })

  const parsed = configSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Configuração inválida." }, { status: 400 })

  try {
    const previous = await getMonitorConfig()
    const next = normalizeConfig(parsed.data)
    await saveMonitorConfig(next)
    // O evento que conta como lead mudou: a varredura recomeça para não misturar dados.
    if (previous.leadEvent !== next.leadEvent) await resetMonitorState()
    await addLog({ kind: "info", message: "Configurações do monitoramento atualizadas." })
    return NextResponse.json(await buildSnapshot())
  } catch (error) {
    console.error("[monitor] config save failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível salvar as configurações." }, { status: 500 })
  }
}
