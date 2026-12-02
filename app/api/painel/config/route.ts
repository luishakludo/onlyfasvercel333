import { NextResponse } from "next/server"
import { isPainelAuthed } from "@/lib/painel/auth"
import { painelConfigSchema } from "@/lib/painel/schema"
import { getPainelConfig, savePainelConfig } from "@/lib/painel/store"

export const dynamic = "force-dynamic"

export async function GET() {
  if (!(await isPainelAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })
  return NextResponse.json(await getPainelConfig(), { headers: { "Cache-Control": "no-store" } })
}

export async function PUT(request: Request) {
  if (!(await isPainelAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })

  const parsed = painelConfigSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return NextResponse.json({ error: `${issue.path.join(".")}: ${issue.message}` }, { status: 400 })
  }

  const slugs = new Set<string>()
  for (const item of [...parsed.data.pages, ...parsed.data.redirectors]) {
    if (slugs.has(item.slug)) {
      return NextResponse.json({ error: `O endereço "${item.slug}" já está em uso.` }, { status: 400 })
    }
    slugs.add(item.slug)
  }

  try {
    const saved = await savePainelConfig(parsed.data)
    return NextResponse.json(saved)
  } catch (error) {
    console.error("[painel] save failed", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Não foi possível salvar." }, { status: 500 })
  }
}
