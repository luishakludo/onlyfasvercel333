import { NextResponse } from "next/server"
import { isAdminAuthed } from "@/lib/admin/auth"
import { capiConfigured } from "@/lib/traffic/capi"
import { BUILT_IN_PIXELS } from "@/lib/traffic/pixels"
import { getTrafficConfig, saveTrafficConfig } from "@/lib/traffic/store"

export const dynamic = "force-dynamic"

export async function GET() {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })
  const config = await getTrafficConfig({ fresh: true })
  return NextResponse.json(
    { config, builtInPixels: BUILT_IN_PIXELS, capiConfigured: capiConfigured() },
    { headers: { "Cache-Control": "no-store" } },
  )
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })
  const result = await saveTrafficConfig(await request.json().catch(() => null))
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
  return NextResponse.json({ config: result.config, builtInPixels: BUILT_IN_PIXELS, capiConfigured: capiConfigured() })
}
