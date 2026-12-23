"use client"

import { useRef, useState } from "react"
import { Loader2, Trash2, Upload } from "lucide-react"
import { getSupabaseClient } from "@/lib/supabase/client"
import { defaultAssets } from "@/lib/admin/templates"
import { OFFER_KEYS, type OfferKey, type PageCreator, type PageMedia, type SalesPage } from "@/lib/admin/types"
import { defaultCreator } from "@/lib/admin/defaults"
import { ErrorNote, Field } from "./clay"

type SlotId = "coverImage" | "profileImage" | "vipDownsellImage" | "basicDownsellVideo" | `offer-${OfferKey}`

type Slot = { id: SlotId; label: string; hint: string; kind: "image" | "video" | "any" }

const IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/gif,image/avif"
const VIDEO_TYPES = "video/mp4,video/webm,video/quicktime"
const ACCEPT: Record<Slot["kind"], string> = { image: IMAGE_TYPES, video: VIDEO_TYPES, any: `${IMAGE_TYPES},${VIDEO_TYPES}` }
const VIDEO_URL = /\.(mp4|webm|mov|m4v)(\?|#|$)/i

const OFFER_NAMES: Record<OfferKey, string> = { vip: "VIP", basic: "Básico", exclusive: "Exclusivo" }

const SLOTS: Slot[] = [
  { id: "coverImage", label: "Capa do perfil", hint: "Faixa no topo da página.", kind: "image" },
  { id: "profileImage", label: "Foto de perfil", hint: "Foto redonda do perfil.", kind: "image" },
  ...OFFER_KEYS.map((offer) => ({
    id: `offer-${offer}` as SlotId,
    label: `Foto ou vídeo do plano ${OFFER_NAMES[offer]}`,
    hint: "Aparece no card do plano e ao abrir os detalhes. Aceita foto ou vídeo.",
    kind: "any" as const,
  })),
  { id: "vipDownsellImage", label: "Imagem da oferta de desconto (VIP e Exclusivo)", hint: "Tela de desconto ao fechar o checkout (back redirect).", kind: "image" },
  { id: "basicDownsellVideo", label: "Vídeo da oferta ao tentar sair (Básico)", hint: "Vídeo do popup de saída e do desconto do Básico.", kind: "video" },
]

function readSlot(media: PageMedia | undefined, id: SlotId): string {
  if (id.startsWith("offer-")) return media?.offerImages?.[id.slice(6) as OfferKey] ?? ""
  return (media?.[id as "coverImage"] as string | undefined) ?? ""
}

function writeSlot(media: PageMedia | undefined, id: SlotId, value: string): PageMedia {
  if (id.startsWith("offer-")) {
    return { ...media, offerImages: { ...media?.offerImages, [id.slice(6)]: value } }
  }
  return { ...media, [id]: value }
}

export function PageMediaEditor({ page, onChange }: { page: SalesPage; onChange: (patch: Partial<SalesPage>) => void }) {
  const fallback = defaultAssets(page.template, page.slug)
  const creator = page.creator ?? {}
  const creatorDefaults = defaultCreator(page.slug)

  const setCreator = (patch: Partial<PageCreator>) => onChange({ creator: { ...creator, ...patch } })

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h4 className="font-display text-base font-bold">Mídias e perfil</h4>
        <p className="text-sm text-ink/60">
          Envie o arquivo ou cole um link. Vale para todas as fotos e vídeos da página. Campo vazio = volta para a mídia padrão. Lembre de salvar no fim da tela.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {SLOTS.map((slot) => (
          <MediaSlot
            key={slot.id}
            slot={slot}
            slug={page.slug}
            value={readSlot(page.media, slot.id)}
            fallback={readSlot(fallback, slot.id)}
            onChange={(url) => onChange({ media: writeSlot(page.media, slot.id, url) })}
          />
        ))}
      </div>

      <div className="clay-inset flex flex-col gap-3 p-3 sm:p-4">
        <p className="text-[15px] font-bold">Perfil</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome">
            {(id) => (
              <input id={id} value={creator.name ?? ""} placeholder={creatorDefaults.name} onChange={(event) => setCreator({ name: event.target.value })} className="clay-input" />
            )}
          </Field>
          <Field label="Usuário (@)">
            {(id) => (
              <input id={id} value={creator.handle ?? ""} placeholder={creatorDefaults.handle} onChange={(event) => setCreator({ handle: event.target.value })} className="clay-input" />
            )}
          </Field>
        </div>
        <Field label="Descrição (bio)">
          {(id) => (
            <textarea
              id={id}
              rows={6}
              value={creator.bio ?? ""}
              placeholder="Texto que aparece abaixo do nome. Vazio = texto padrão."
              onChange={(event) => setCreator({ bio: event.target.value })}
              className="clay-input resize-y"
            />
          )}
        </Field>
      </div>
    </div>
  )
}

function MediaSlot({
  slot,
  slug,
  value,
  fallback,
  onChange,
}: {
  slot: Slot
  slug: string
  value: string
  fallback: string
  onChange: (url: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const shown = value || fallback

  async function upload(file: File) {
    setBusy(true)
    setError("")
    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: file.type, slug }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data) throw new Error(data?.error ?? "Não foi possível enviar o arquivo.")

      const { error: uploadError } = await getSupabaseClient()
        .storage.from(data.bucket)
        .uploadToSignedUrl(data.path, data.token, file, { contentType: file.type })
      if (uploadError) throw new Error("Falha no envio. Confira se o arquivo tem até 50 MB.")

      onChange(data.publicUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar o arquivo.")
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <fieldset className="clay-inset flex min-w-0 flex-col gap-3 p-3 sm:p-4">
      <legend className="sr-only">{slot.label}</legend>
      <div>
        <p className="text-[15px] font-bold">{slot.label}</p>
        <p className="text-sm text-ink/55">{slot.hint}</p>
      </div>

      <div className="flex h-36 items-center justify-center overflow-hidden rounded-2xl bg-ink/5">
        {shown ? (
          slot.kind === "video" || (slot.kind === "any" && VIDEO_URL.test(shown)) ? (
            <video key={shown} src={shown} muted loop playsInline controls className="h-full w-full object-cover" aria-label={slot.label} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt={`Prévia: ${slot.label}`} className="h-full w-full object-cover" />
          )
        ) : (
          <span className="text-sm text-ink/50">Sem mídia</span>
        )}
      </div>

      <Field label="Link">
        {(id) => (
          <input
            id={id}
            value={value}
            placeholder={fallback ? "Usando a mídia padrão" : "https://..."}
            onChange={(event) => onChange(event.target.value)}
            className="clay-input"
          />
        )}
      </Field>

      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT[slot.kind]}
          className="sr-only"
          aria-label={`Enviar arquivo: ${slot.label}`}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void upload(file)
          }}
        />
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="clay-btn-soft disabled:opacity-60">
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Upload className="size-4" aria-hidden="true" />}
          {busy ? "Enviando..." : "Enviar arquivo"}
        </button>
        {value ? (
          <button type="button" onClick={() => onChange("")} className="clay-btn-soft">
            <Trash2 className="size-4" aria-hidden="true" />
            Usar padrão
          </button>
        ) : null}
      </div>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
    </fieldset>
  )
}
