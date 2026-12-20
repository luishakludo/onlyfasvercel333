import { NextResponse } from "next/server"
import { z } from "zod"
import { isAdminAuthed } from "@/lib/admin/auth"
import { createDeliverable, deleteDeliverable, deliverableCreateSchema, deliverableUpdateSchema, listDeliverables, updateDeliverable } from "@/lib/members/deliverables"
import { membersFailure } from "@/lib/members/http"

export const dynamic = "force-dynamic"

const denied = () => NextResponse.json({ error: "Não autorizado." }, { status: 401 })
const invalid = () => NextResponse.json({ error: "Dados inválidos." }, { status: 400 })

export async function GET(request: Request) {
  if (!(await isAdminAuthed())) return denied()
  const slug = new URL(request.url).searchParams.get("page") ?? undefined
  try {
    return NextResponse.json({ items: await listDeliverables(slug) })
  } catch (error) {
    return membersFailure(error, "admin-deliverables")
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthed())) return denied()
  const parsed = deliverableCreateSchema.safeParse(await request.json().catch(() => null))
  // O caminho do arquivo precisa pertencer à mesma página e plano informados.
  if (!parsed.success || !parsed.data.storagePath.startsWith(`members/${parsed.data.pageSlug}/${parsed.data.plan}/`)) return invalid()
  try {
    await createDeliverable(parsed.data)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return membersFailure(error, "admin-deliverable-create")
  }
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthed())) return denied()
  const parsed = deliverableUpdateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return invalid()
  try {
    await updateDeliverable(parsed.data)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return membersFailure(error, "admin-deliverable-update")
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthed())) return denied()
  const parsed = z.object({ id: z.string().uuid() }).safeParse(await request.json().catch(() => null))
  if (!parsed.success) return invalid()
  try {
    await deleteDeliverable(parsed.data.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return membersFailure(error, "admin-deliverable-delete")
  }
}
