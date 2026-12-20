import { NextResponse } from "next/server"
import { isAdminAuthed } from "@/lib/admin/auth"
import { deliverySettingsSchema, getDeliverySettingsStrict, saveDeliverySettings } from "@/lib/members/config"
import { membersConfigured } from "@/lib/members/db"
import { membersFailure } from "@/lib/members/http"
import { EXIT_CHAT_SLUGS } from "@/lib/members/types"

export const dynamic = "force-dynamic"

const denied = () => NextResponse.json({ error: "Não autorizado." }, { status: 401 })

export async function GET() {
  if (!(await isAdminAuthed())) return denied()
  const defaults = [...EXIT_CHAT_SLUGS]
  if (!membersConfigured()) return NextResponse.json({ configured: false, settings: { pages: {} }, defaults })
  try {
    return NextResponse.json({ configured: true, settings: await getDeliverySettingsStrict(), defaults })
  } catch (error) {
    return membersFailure(error, "admin-delivery")
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminAuthed())) return denied()
  const parsed = deliverySettingsSchema.safeParse((await request.json().catch(() => null))?.settings)
  if (!parsed.success) return NextResponse.json({ error: "Configuração inválida." }, { status: 400 })
  try {
    return NextResponse.json({ settings: await saveDeliverySettings(parsed.data) })
  } catch (error) {
    return membersFailure(error, "admin-delivery-save")
  }
}
