import { z } from "zod"
import { CONTENT_BUCKET, getServiceSupabase } from "./db"
import { PLANS, type ContentKind, type ContentSection, type Plan } from "./types"

export const UPLOAD_TYPES: Record<string, { ext: string; kind: ContentKind }> = {
  "image/jpeg": { ext: "jpg", kind: "photo" },
  "image/png": { ext: "png", kind: "photo" },
  "image/webp": { ext: "webp", kind: "photo" },
  "image/gif": { ext: "gif", kind: "photo" },
  "video/mp4": { ext: "mp4", kind: "video" },
  "video/webm": { ext: "webm", kind: "video" },
  "video/quicktime": { ext: "mov", kind: "video" },
}

const slugSchema = z.string().regex(/^[a-z0-9-]{2,60}$/)

export const deliverableCreateSchema = z.object({
  pageSlug: slugSchema,
  plan: z.enum(PLANS),
  kind: z.enum(["photo", "video"]),
  section: z.enum(["post", "media"]).default("media"),
  collection: z.string().trim().max(60).default("Geral"),
  title: z.string().trim().max(120).default(""),
  description: z.string().trim().max(500).default(""),
  storagePath: z.string().regex(/^[a-z0-9-]{2,60}\/(basic|exclusive|vip)\/[A-Za-z0-9._-]{8,120}$/),
})

export const deliverableUpdateSchema = z.object({
  id: z.string().uuid(),
  plan: z.enum(PLANS).optional(),
  section: z.enum(["post", "media"]).optional(),
  collection: z.string().trim().max(60).optional(),
  title: z.string().trim().max(120).optional(),
  description: z.string().trim().max(500).optional(),
  published: z.boolean().optional(),
  position: z.number().int().min(0).max(100000).optional(),
})

export type AdminDeliverable = {
  id: string
  pageSlug: string
  plan: Plan
  kind: ContentKind
  section: ContentSection
  collection: string
  title: string
  description: string
  published: boolean
  position: number
  previewUrl: string
}

export async function listDeliverables(pageSlug?: string): Promise<AdminDeliverable[]> {
  const db = getServiceSupabase()
  let query = db.from("member_deliverables").select("*").order("page_slug").order("collection").order("position").order("created_at")
  if (pageSlug) query = query.eq("page_slug", pageSlug)
  const { data, error } = await query.limit(1000)
  if (error) throw error
  const rows = data ?? []
  const signed = rows.length
    ? await db.storage.from(CONTENT_BUCKET).createSignedUrls(rows.map((row) => row.storage_path), 60 * 30)
    : { data: [] as { path: string | null; signedUrl: string }[] }
  const urls = new Map((signed.data ?? []).map((entry) => [entry.path, entry.signedUrl]))
  return rows.map((row) => ({
    id: row.id,
    pageSlug: row.page_slug,
    plan: row.plan,
    kind: row.kind,
    section: row.section === "post" ? "post" : "media",
    collection: row.collection,
    title: row.title,
    description: row.description,
    published: row.published,
    position: row.position,
    previewUrl: urls.get(row.storage_path) ?? "",
  }))
}

export async function createDeliverable(input: z.infer<typeof deliverableCreateSchema>) {
  const { data: last } = await getServiceSupabase()
    .from("member_deliverables")
    .select("position")
    .eq("page_slug", input.pageSlug)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle()
  const { error } = await getServiceSupabase().from("member_deliverables").insert({
    page_slug: input.pageSlug,
    plan: input.plan,
    kind: input.kind,
    section: input.section,
    collection: input.collection || "Geral",
    title: input.title,
    description: input.description,
    storage_path: input.storagePath,
    position: (last?.position ?? -1) + 1,
  })
  if (error) throw error
}

export async function updateDeliverable(input: z.infer<typeof deliverableUpdateSchema>) {
  const { id, ...fields } = input
  const patch = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined))
  if (!Object.keys(patch).length) return
  const { error } = await getServiceSupabase().from("member_deliverables").update(patch).eq("id", id)
  if (error) throw error
}

export async function deleteDeliverable(id: string) {
  const db = getServiceSupabase()
  const { data } = await db.from("member_deliverables").select("storage_path").eq("id", id).maybeSingle()
  const { error } = await db.from("member_deliverables").delete().eq("id", id)
  if (error) throw error
  if (data?.storage_path) await db.storage.from(CONTENT_BUCKET).remove([data.storage_path])
}
