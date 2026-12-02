import { NextResponse } from "next/server"
import { isPainelAuthed } from "@/lib/painel/auth"
import { aggregate, rangeStart } from "@/lib/painel/metrics"
import { getPainelConfig, listEvents } from "@/lib/painel/store"
import type { MetricsRange } from "@/lib/painel/types"

export const dynamic = "force-dynamic"

const RANGES: MetricsRange[] = ["today", "7d", "30d", "all"]

export async function GET(request: Request) {
  if (!(await isPainelAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const rangeParam = searchParams.get("range") as MetricsRange
  const range = RANGES.includes(rangeParam) ? rangeParam : "today"
  const target = (searchParams.get("target") ?? "all").slice(0, 80)

  try {
    const [config, events] = await Promise.all([getPainelConfig(), listEvents(rangeStart(range))])
    return NextResponse.json(aggregate(events, config, range, target), { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("[painel] metrics failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível carregar as métricas." }, { status: 500 })
  }
}
