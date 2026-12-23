import { NextResponse } from "next/server"
import { isAdminAuthed } from "@/lib/admin/auth"
import { buildSnapshot, runMonitor } from "@/lib/monitor/check"

export const dynamic = "force-dynamic"
export const maxDuration = 60

export async function POST(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })
  try {
    await runMonitor(new URL(request.url).origin)
    return NextResponse.json(await buildSnapshot())
  } catch (error) {
    console.error("[monitor] manual run failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível verificar agora." }, { status: 500 })
  }
}
