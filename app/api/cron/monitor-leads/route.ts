import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { isAdminAuthed } from "@/lib/admin/auth"
import { runMonitor } from "@/lib/monitor/check"
import { addLog, getLastRun } from "@/lib/monitor/store"

export const dynamic = "force-dynamic"
export const maxDuration = 60

const MIN_GAP_MS = 20_000

function hasValidSecret(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const sent = request.headers.get("authorization") ?? ""
  const expected = `Bearer ${secret}`
  const a = Buffer.from(sent)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

// Com CRON_SECRET definido, só o agendador da Vercel passa. Sem ele, aceita o agendador pelo
// user-agent: a rotina é idempotente e limitada por intervalo mínimo, então não há efeito colateral.
async function isAllowed(request: Request) {
  if (hasValidSecret(request)) return true
  if (!process.env.CRON_SECRET && (request.headers.get("user-agent") ?? "").startsWith("vercel-cron/")) return true
  return isAdminAuthed()
}

export async function GET(request: Request) {
  if (!(await isAllowed(request))) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })

  try {
    const lastRun = await getLastRun()
    if (lastRun && Date.now() - Date.parse(lastRun.t) < MIN_GAP_MS) {
      return NextResponse.json({ ok: true, skipped: true })
    }
    const result = await runMonitor(new URL(request.url).origin)
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown"
    console.error("[monitor] cron failed", message)
    await addLog({ kind: "error", message: `Falha na verificação automática: ${message.slice(0, 120)}` })
    return NextResponse.json({ ok: false, error: "Falha na verificação." }, { status: 500 })
  }
}
