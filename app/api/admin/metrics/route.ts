import { NextResponse } from "next/server"
import { isAdminAuthed } from "@/lib/admin/auth"
import { aggregate, rangeStart } from "@/lib/admin/metrics"
import { getAdminConfig, listEvents } from "@/lib/admin/store"
import type { MetricsRange } from "@/lib/admin/types"

export const dynamic = "force-dynamic"

const RANGES: MetricsRange[] = ["today", "7d", "30d", "all"]

export async function GET(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const rangeParam = searchParams.get("range") as MetricsRange
  const range = RANGES.includes(rangeParam) ? rangeParam : "today"
  const target = (searchParams.get("target") ?? "all").slice(0, 80)

  try {
    const [kind, slug] = target.includes(":") ? (target.split(":", 2) as [string, string]) : []
    const [config, events] = await Promise.all([
      getAdminConfig(),
      listEvents(rangeStart(range), kind && slug ? { kind, target: slug } : undefined),
    ])
    return NextResponse.json(aggregate(events, config, range, target), { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("[admin] metrics failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível carregar as métricas." }, { status: 500 })
  }
}
