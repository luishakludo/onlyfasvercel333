import { NextResponse } from "next/server"
import { isAdminAuthed } from "@/lib/admin/auth"
import { getAdminConfig } from "@/lib/admin/store"
import { getMembersConfigStrict, saveMembersConfig } from "@/lib/members/config"
import { membersConfigured } from "@/lib/members/db"
import { membersFailure } from "@/lib/members/http"
import { defaultMembersConfig, membersConfigSchema } from "@/lib/members/types"

export const dynamic = "force-dynamic"

async function pageOptions() {
  const config = await getAdminConfig()
  return config.pages.map((page) => ({ slug: page.slug, name: page.name }))
}

export async function GET() {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })
  const pages = await pageOptions()
  if (!membersConfigured()) return NextResponse.json({ configured: false, config: defaultMembersConfig(), pages })
  try {
    return NextResponse.json({ configured: true, config: await getMembersConfigStrict(), pages })
  } catch (error) {
    return membersFailure(error, "admin-config")
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })
  const parsed = membersConfigSchema.safeParse((await request.json().catch(() => null))?.config)
  if (!parsed.success) return NextResponse.json({ error: "Configuração inválida." }, { status: 400 })
  try {
    return NextResponse.json({ config: await saveMembersConfig(parsed.data) })
  } catch (error) {
    return membersFailure(error, "admin-config-save")
  }
}
