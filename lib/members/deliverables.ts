import { randomUUID } from "node:crypto"
import { z } from "zod"
import { CONTENT_BUCKET, CONTENT_PREFIX, getServiceSupabase } from "./db"
import { kvDelete, kvGet, kvList, kvSet } from "./kv"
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

const DELIVERABLE_KEY = "members:del:"
const slugSchema = z.string().regex(/^[a-z0-9-]{2,60}$/)

export const deliverableCreateSchema = z.object({
  pageSlug: slugSchema,
  plan: z.enum(PLANS),
  kind: z.enum(["photo", "video"]),
  section: z.enum(["post", "media"]).default("media"),
  collection: z.string().trim().max(60).default("Geral"),
  title: z.string().trim().max(120).default(""),
  description: z.string().trim().max(500).default(""),
  storagePath: z.string().regex(new RegExp(`^${CONTENT_PREFIX}/[a-z0-9-]{2,60}/(basic|exclusive|vip)/[A-Za-z0-9._-]{8,120}$`)),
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

export type DeliverableRow = {
  id: string
  page_slug: string
  plan: Plan
  kind: ContentKind
  section: ContentSection
  collection: string
  title: string
  description: string
  storage_path: string
  published: boolean
  position: number
  created_at: string
}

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

/** Todos os conteúdos (opcionalmente de uma só página), já na ordem de exibição do painel. */
export async function listDeliverableRows(pageSlug?: string): Promise<DeliverableRow[]> {
  const rows = await kvList<DeliverableRow>(DELIVERABLE_KEY, 2000)
  return rows
    .filter((row) => !pageSlug || row.page_slug === pageSlug)
    .sort(
      (a, b) =>
        a.page_slug.localeCompare(b.page_slug) ||
        a.collection.localeCompare(b.collection) ||
        a.position - b.position ||
        a.created_at.localeCompare(b.created_at),
    )
}

export async function listDeliverables(pageSlug?: string): Promise<AdminDeliverable[]> {
  const rows = await listDeliverableRows(pageSlug)
  const signed = rows.length
    ? await getServiceSupabase().storage.from(CONTENT_BUCKET).createSignedUrls(rows.map((row) => row.storage_path), 60 * 30)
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
  const existing = await listDeliverableRows(input.pageSlug)
  const id = randomUUID()
  const row: DeliverableRow = {
    id,
    page_slug: input.pageSlug,
    plan: input.plan,
    kind: input.kind,
    section: input.section,
    collection: input.collection || "Geral",
    title: input.title,
    description: input.description,
    storage_path: input.storagePath,
    published: true,
    position: existing.reduce((max, item) => Math.max(max, item.position), -1) + 1,
    created_at: new Date().toISOString(),
  }
  await kvSet(`${DELIVERABLE_KEY}${id}`, row)
}

export async function updateDeliverable(input: z.infer<typeof deliverableUpdateSchema>) {
  const { id, ...fields } = input
  const patch = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined))
  if (!Object.keys(patch).length) return
  const current = await kvGet<DeliverableRow>(`${DELIVERABLE_KEY}${id}`)
  if (!current) return
  await kvSet(`${DELIVERABLE_KEY}${id}`, { ...current, ...patch })
}

export async function deleteDeliverable(id: string) {
  const current = await kvGet<DeliverableRow>(`${DELIVERABLE_KEY}${id}`)
  await kvDelete(`${DELIVERABLE_KEY}${id}`)
  if (current?.storage_path) await getServiceSupabase().storage.from(CONTENT_BUCKET).remove([current.storage_path])
}
