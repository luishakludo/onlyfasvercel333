"use client"

import { useRef, useState } from "react"
import useSWR from "swr"
import { LoaderCircle, Trash2, Upload } from "lucide-react"
import { getSupabaseClient } from "@/lib/supabase/client"
import type { AdminDeliverable } from "@/lib/members/deliverables"
import { PLANS, PLAN_LABEL, type Plan } from "@/lib/members/types"
import { ClaySwitch, EmptyNote, ErrorNote, Field } from "../clay"
import { adminFetcher } from "../use-admin-data"

type PageOption = { slug: string; name: string }

const BUCKET = "page-media"

async function patch(body: Record<string, unknown>) {
  const response = await fetch("/api/admin/members/deliverables", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.error ?? "Não foi possível salvar.")
}

function Row({ item, onChanged, onError }: { item: AdminDeliverable; onChanged: () => void; onError: (message: string) => void }) {
  const [collection, setCollection] = useState(item.collection)
  const [title, setTitle] = useState(item.title)
  const [description, setDescription] = useState(item.description)

  async function run(body: Record<string, unknown>) {
    try {
      await patch({ id: item.id, ...body })
      onChanged()
    } catch (caught) {
      onError(caught instanceof Error ? caught.message : "Não foi possível salvar.")
    }
  }

  async function remove() {
    if (!window.confirm("Remover este conteúdo? O arquivo também será apagado.")) return
    const response = await fetch("/api/admin/members/deliverables", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id }),
    })
    if (response.ok) onChanged()
    else onError("Não foi possível remover.")
  }

  return (
    <li className="clay-inset flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
      <div className="size-20 shrink-0 overflow-hidden rounded-2xl bg-ink/10">
        {item.previewUrl &&
          (item.kind === "video" ? (
            <video src={item.previewUrl} muted preload="metadata" className="size-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.previewUrl} alt="" className="size-full object-cover" />
          ))}
      </div>
      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-3">
        <select aria-label="Onde aparece" value={item.section} onChange={(event) => run({ section: event.target.value })} className="clay-input">
          <option value="media">Mídia (grade)</option>
          <option value="post">Postagem (feed)</option>
        </select>
        <select aria-label="Plano" value={item.plan} onChange={(event) => run({ plan: event.target.value })} className="clay-input">
          {PLANS.map((plan) => (
            <option key={plan} value={plan}>
              {PLAN_LABEL[plan]}
            </option>
          ))}
        </select>
        <input aria-label="Coleção" value={collection} maxLength={60} onChange={(event) => setCollection(event.target.value)} onBlur={() => collection !== item.collection && run({ collection })} className="clay-input" placeholder="Coleção" />
        {item.section === "post" && (
          <input aria-label="Legenda da postagem" value={description} maxLength={500} onChange={(event) => setDescription(event.target.value)} onBlur={() => description !== item.description && run({ description })} className="clay-input sm:col-span-3" placeholder="Legenda da postagem" />
        )}
        <input aria-label="Título" value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} onBlur={() => title !== item.title && run({ title })} className="clay-input sm:col-span-3" placeholder="Título (opcional)" />
      </div>
      <div className="flex items-center gap-3">
        <ClaySwitch checked={item.published} onChange={(published) => run({ published })} label="Publicado" />
        <button type="button" onClick={remove} className="clay-btn-icon" aria-label="Remover conteúdo">
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  )
}

export function DeliverablesEditor({ pages, fixedSlug, onlySection }: { pages: PageOption[]; fixedSlug?: string; onlySection?: "media" | "post" }) {
  const [page, setPage] = useState(fixedSlug ?? pages[0]?.slug ?? "")
  const [plan, setPlan] = useState<Plan>("basic")
  const [collection, setCollection] = useState("Geral")
  const [pickedSection, setSection] = useState<"media" | "post">("media")
  const section = onlySection ?? pickedSection
  const [caption, setCaption] = useState("")
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState("")
  const [error, setError] = useState("")
  const input = useRef<HTMLInputElement>(null)

  const activePage = fixedSlug || page || pages[0]?.slug || ""
  const { data, mutate } = useSWR<{ items: AdminDeliverable[] }>(
    activePage ? `/api/admin/members/deliverables?page=${encodeURIComponent(activePage)}` : null,
    adminFetcher,
    { revalidateOnFocus: false },
  )

  async function upload(files: FileList | null) {
    if (!files?.length || !activePage) return
    setBusy(true)
    setError("")
    const supabase = getSupabaseClient()
    try {
      let done = 0
      for (const file of Array.from(files)) {
        setProgress(`Enviando ${done + 1} de ${files.length}…`)
        const sign = await fetch("/api/admin/members/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentType: file.type, pageSlug: activePage, plan }),
        })
        const signed = await sign.json().catch(() => null)
        if (!sign.ok) throw new Error(signed?.error ?? `Não foi possível enviar ${file.name}.`)

        const sent = await supabase.storage.from(BUCKET).uploadToSignedUrl(signed.path, signed.token, file, { contentType: file.type })
        if (sent.error) throw new Error(`Falha ao enviar ${file.name}.`)

        const save = await fetch("/api/admin/members/deliverables", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pageSlug: activePage, plan, kind: signed.kind, section, collection: collection.trim() || "Geral", title: "", description: section === "post" ? caption.trim() : "", storagePath: signed.path }),
        })
        if (!save.ok) throw new Error((await save.json().catch(() => null))?.error ?? "Não foi possível registrar o arquivo.")
        done += 1
      }
      await mutate()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Falha no envio.")
    } finally {
      setBusy(false)
      setProgress("")
      if (input.current) input.current.value = ""
    }
  }

  const items = (data?.items ?? []).filter((item) => !onlySection || item.section === onlySection)

  return (
    <div className="flex flex-col gap-4">
      <section className="clay flex flex-col gap-4 p-4">
        <p className="text-sm text-ink/60">
          Fotos e vídeos ficam guardados em um espaço privado. O cliente só vê o que o plano dele libera, e um plano maior inclui os menores.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {!fixedSlug && (
            <Field label="Modelo (página)">
              {(id) => (
                <select id={id} value={activePage} onChange={(event) => setPage(event.target.value)} className="clay-input">
                  {pages.map((option) => (
                    <option key={option.slug} value={option.slug}>
                      {option.name} ({option.slug})
                    </option>
                  ))}
                </select>
              )}
            </Field>
          )}
          <Field label="Plano dos novos arquivos">
            {(id) => (
              <select id={id} value={plan} onChange={(event) => setPlan(event.target.value as Plan)} className="clay-input">
                {PLANS.map((value) => (
                  <option key={value} value={value}>
                    {PLAN_LABEL[value]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Coleção">{(id) => <input id={id} value={collection} maxLength={60} onChange={(event) => setCollection(event.target.value)} className="clay-input" />}</Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {!onlySection && (
            <Field label="Onde aparece">
              {(id) => (
                <select id={id} value={section} onChange={(event) => setSection(event.target.value as "media" | "post")} className="clay-input">
                  <option value="media">Mídia: grade do perfil (entrega em massa)</option>
                  <option value="post">Postagem: feed e perfil, com legenda</option>
                </select>
              )}
            </Field>
          )}
          {section === "post" && (
            <div className={onlySection ? "sm:col-span-3" : "sm:col-span-2"}>
              <Field label="Legenda das postagens (vale para todos os arquivos deste envio)">
                {(id) => <input id={id} value={caption} maxLength={500} onChange={(event) => setCaption(event.target.value)} className="clay-input" placeholder="Ex.: Rate me 1-10" />}
              </Field>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" multiple hidden onChange={(event) => upload(event.target.files)} />
          <button type="button" disabled={busy || !activePage} onClick={() => input.current?.click()} className="clay-btn">
            {busy ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Upload className="size-4" aria-hidden="true" />}
            {busy ? progress : "Enviar fotos e vídeos"}
          </button>
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
      </section>

      {items.length === 0 ? (
        <EmptyNote>{onlySection === "post" ? "Nenhuma postagem enviada para esta página ainda." : "Nenhum conteúdo enviado para esta página ainda."}</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <Row key={`${item.id}-${item.plan}-${item.published}`} item={item} onChanged={() => mutate()} onError={setError} />
          ))}
        </ul>
      )}
    </div>
  )
}
