import { NextResponse } from "next/server"
import { z } from "zod"
import { isAdminAuthed } from "@/lib/admin/auth"
import { getServerSupabase } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export const MEDIA_BUCKET = "page-media"

const ALLOWED: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
}

const bodySchema = z.object({ contentType: z.string().trim().max(100), slug: z.string().trim().max(40).optional() })

// Gera uma URL de envio assinada: o arquivo vai direto do navegador para o Supabase Storage,
// sem passar pelo limite de tamanho das funções da Vercel (importante para vídeos).
export async function POST(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  const extension = parsed.success ? ALLOWED[parsed.data.contentType.toLowerCase()] : undefined
  if (!parsed.success || !extension) {
    return NextResponse.json({ error: "Formato não aceito. Use JPG, PNG, WEBP, GIF, AVIF, MP4, WEBM ou MOV." }, { status: 400 })
  }

  const folder = (parsed.data.slug ?? "geral").replace(/[^a-z0-9-]/gi, "").toLowerCase() || "geral"
  const path = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${extension}`

  const supabase = getServerSupabase()
  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUploadUrl(path)
  if (error || !data) {
    console.error("[admin] upload url failed", error?.message ?? "unknown")
    return NextResponse.json(
      { error: "Não foi possível preparar o envio. Rode o SQL do bucket page-media no Supabase (scripts/page-media-storage.sql)." },
      { status: 500 },
    )
  }

  const { data: pub } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path)
  return NextResponse.json({ path, token: data.token, publicUrl: pub.publicUrl, bucket: MEDIA_BUCKET })
}
