import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import { isAdminAuthed } from "@/lib/admin/auth"
import { CONTENT_BUCKET, CONTENT_PREFIX, getServiceSupabase } from "@/lib/members/db"
import { UPLOAD_TYPES } from "@/lib/members/deliverables"
import { membersFailure } from "@/lib/members/http"
import { PLANS } from "@/lib/members/types"

export const dynamic = "force-dynamic"

const bodySchema = z.object({
  contentType: z.string().trim().max(100),
  pageSlug: z.string().regex(/^[a-z0-9-]{2,60}$/),
  plan: z.enum(PLANS),
})

// URL de envio assinada: o arquivo vai direto do navegador para o bucket privado, sem passar pelo limite das funções.
export async function POST(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  const type = parsed.success ? UPLOAD_TYPES[parsed.data.contentType.toLowerCase()] : undefined
  if (!parsed.success || !type) return NextResponse.json({ error: "Formato não suportado (use JPG, PNG, WEBP, GIF, MP4, WEBM ou MOV)." }, { status: 400 })

  const path = `${CONTENT_PREFIX}/${parsed.data.pageSlug}/${parsed.data.plan}/${randomUUID()}.${type.ext}`
  try {
    const { data, error } = await getServiceSupabase().storage.from(CONTENT_BUCKET).createSignedUploadUrl(path)
    if (error || !data) throw error ?? new Error("upload url")
    return NextResponse.json({ path, token: data.token, kind: type.kind })
  } catch (error) {
    return membersFailure(error, "admin-upload")
  }
}
