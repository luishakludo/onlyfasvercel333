import { NextResponse } from "next/server"
import { isAdminAuthed } from "@/lib/admin/auth"
import { aggregate, periodBounds } from "@/lib/admin/metrics"
import { getAdminConfig, listEvents } from "@/lib/admin/store"
import type { MetricsRange, Period } from "@/lib/admin/types"
import { getRates } from "@/lib/pricing/rates"

export const dynamic = "force-dynamic"

const RANGES: MetricsRange[] = ["today", "yesterday", "3d", "7d", "30d", "all", "custom"]

export async function GET(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const rangeParam = searchParams.get("range") as MetricsRange
  const requested: Period = {
    range: RANGES.includes(rangeParam) ? rangeParam : "7d",
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
  }
  const target = (searchParams.get("target") ?? "all").slice(0, 80)

  try {
    const bounds = periodBounds(requested)
    const [kind, slug] = target.includes(":") ? (target.split(":", 2) as [string, string]) : []
    const [config, events, rates] = await Promise.all([
      getAdminConfig(),
      listEvents(bounds.start, kind && slug ? { kind, target: slug } : undefined, bounds.end),
      getRates(),
    ])
    return NextResponse.json(aggregate(events, config, bounds.period, target, rates), { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("[admin] metrics failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível carregar as métricas." }, { status: 500 })
  }
}
