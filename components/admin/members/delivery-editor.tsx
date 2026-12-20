"use client"

import { useState } from "react"
import useSWR from "swr"
import { LoaderCircle } from "lucide-react"
import type { DeliverySettings } from "@/lib/members/config"
import { DEFAULT_WELCOME } from "@/lib/members/types"
import { ClaySwitch, ErrorNote, Field } from "../clay"
import { adminFetcher } from "../use-admin-data"

type Payload = { configured: boolean; settings: DeliverySettings; defaults: string[] }

export function DeliveryEditor({ slug, name }: { slug: string; name: string }) {
  const { data, error: loadError, mutate } = useSWR<Payload>("/api/admin/members/delivery", adminFetcher, { revalidateOnFocus: false })
  const [inApp, setInApp] = useState<boolean | null>(null)
  const [welcome, setWelcome] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState("")

  if (loadError) return <ErrorNote>{loadError.message}</ErrorNote>
  if (!data) return <p className="clay-inset p-4 text-sm text-ink/60">Carregando…</p>

  const stored = data.settings.pages[slug]
  const currentInApp = inApp ?? stored?.inApp ?? data.defaults.includes(slug)
  const currentWelcome = welcome ?? stored?.welcome ?? ""
  const dirty = inApp !== null || welcome !== null

  async function save() {
    if (!data) return
    setSaving(true)
    setError("")
    try {
      const settings: DeliverySettings = { pages: { ...data.settings.pages, [slug]: { inApp: currentInApp, welcome: currentWelcome } } }
      const response = await fetch("/api/admin/members/delivery", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      })
      const body = await response.json().catch(() => null)
      if (!response.ok) throw new Error(body?.error ?? "Não foi possível salvar.")
      await mutate({ ...data, settings: body.settings }, { revalidate: false })
      setInApp(null)
      setWelcome(null)
      setSaved(true)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="clay-inset flex flex-col gap-4 p-4">
      <p className="text-sm text-ink/60">
        Com a entrega dentro da In Priv ligada, quem compra cria usuário e senha, entra direto e vê o conteúdo na área de acessos. Desligada, a pessoa recebe o link externo de sempre.
      </p>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-display text-base font-bold">{name}</h2>
          <p className="text-xs text-ink/50">{slug}</p>
        </div>
        <ClaySwitch
          checked={currentInApp}
          onChange={(on) => {
            setInApp(on)
            setSaved(false)
          }}
          label={`Entregar ${name} dentro da In Priv`}
        />
      </div>
      <Field label="Mensagem de boas-vindas no chat" hint="Chega na conversa do cliente assim que a compra é vinculada.">
        {(id) => (
          <textarea
            id={id}
            rows={3}
            maxLength={600}
            value={currentWelcome}
            placeholder={DEFAULT_WELCOME}
            onChange={(event) => {
              setWelcome(event.target.value)
              setSaved(false)
            }}
            className="clay-input"
          />
        )}
      </Field>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex items-center gap-3">
        <button type="button" onClick={save} disabled={!dirty || saving} className="clay-btn">
          {saving && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
          Salvar entrega
        </button>
        {saved && <span className="text-sm font-semibold text-jade">Salvo.</span>}
      </div>
    </section>
  )
}
