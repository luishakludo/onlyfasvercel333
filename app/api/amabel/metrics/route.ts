import { NextResponse } from "next/server"
import { AMABEL_LINK_SLUG, AMABEL_PAGE_SLUG, isAmabelAuthed } from "@/lib/amabel/auth"
import { aggregate, periodBounds } from "@/lib/admin/metrics"
import { getAdminConfig, listEvents } from "@/lib/admin/store"
import type { AdminConfig, MetricsRange, Period } from "@/lib/admin/types"
import { getRates } from "@/lib/pricing/rates"

export const dynamic = "force-dynamic"

const RANGES: MetricsRange[] = ["today", "yesterday", "3d", "7d", "30d", "all", "custom"]

export async function GET(request: Request) {
  if (!(await isAmabelAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const rangeParam = searchParams.get("range") as MetricsRange
  const requested: Period = {
    range: RANGES.includes(rangeParam) ? rangeParam : "7d",
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
  }

  try {
    const bounds = periodBounds(requested)
    // O escopo é fixo no servidor: esta área só enxerga a page5 e o link livia1.
    const [config, pageEvents, linkEvents, rates] = await Promise.all([
      getAdminConfig(),
      listEvents(bounds.start, { kind: "page", target: AMABEL_PAGE_SLUG }, bounds.end),
      listEvents(bounds.start, { kind: "redirect", target: AMABEL_LINK_SLUG }, bounds.end),
      getRates(),
    ])

    const page = config.pages.find((item) => item.slug === AMABEL_PAGE_SLUG)
    const link = config.redirectors.find((item) => item.slug === AMABEL_LINK_SLUG) ?? {
      slug: AMABEL_LINK_SLUG,
      name: "livia1",
      active: true,
      builtin: false,
      brUrl: "",
      intlUrl: "",
    }
    const scoped: AdminConfig = { pages: page ? [page] : [], redirectors: [link] }

    const events = [...pageEvents, ...linkEvents]
    const overview = aggregate(events, scoped, bounds.period, "all", rates)
    const focused = aggregate(pageEvents, scoped, bounds.period, `page:${AMABEL_PAGE_SLUG}`, rates)

    return NextResponse.json({ ...overview, detail: focused.detail }, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("[amabel] metrics failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível carregar as métricas." }, { status: 500 })
  }
}
