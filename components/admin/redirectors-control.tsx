"use client"

import { useState } from "react"
import { ExternalLink, Globe, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { pagePath, redirectorPath, type Redirector, type SalesPage } from "@/lib/admin/types"
import { ClaySwitch, ErrorNote, Field } from "./clay"
import { Flag } from "./flag"

const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,39}$/

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
}

export function NewRedirectorForm({ usedSlugs, onAdd, onCancel }: { usedSlugs: Set<string>; onAdd: (item: Redirector) => void; onCancel: () => void }) {
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [brUrl, setBrUrl] = useState("")
  const [intlUrl, setIntlUrl] = useState("")
  const [error, setError] = useState("")

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const finalSlug = slugify(slug || name)
    if (!name.trim()) return setError("Dê um nome para o link.")
    if (!SLUG_RE.test(finalSlug)) return setError("O endereço precisa ter de 2 a 40 letras minúsculas, números ou hífen.")
    if (usedSlugs.has(finalSlug)) return setError(`O endereço "${finalSlug}" já está em uso.`)
    if (!brUrl.trim() || !intlUrl.trim()) return setError("Preencha os dois destinos.")

    onAdd({ slug: finalSlug, name: name.trim(), active: true, builtin: false, brUrl: brUrl.trim(), intlUrl: intlUrl.trim() })
    setName("")
    setSlug("")
    setBrUrl("")
    setIntlUrl("")
    setError("")
  }

  return (
    <form onSubmit={submit} className="clay flex flex-col gap-4 p-4 sm:p-5">
      <h3 className="font-display text-lg font-bold">Novo redirecionador</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nome">
          {(id) => <input id={id} value={name} onChange={(event) => setName(event.target.value)} className="clay-input" placeholder="Ex.: Bot da Marina" />}
        </Field>
        <Field label="Endereço" hint={`Ficará em /r/${slugify(slug || name) || "endereco"}`}>
          {(id) => <input id={id} value={slug} onChange={(event) => setSlug(event.target.value)} className="clay-input" placeholder={slugify(name) || "marina"} />}
        </Field>
        <Field label="Destino no Brasil">
          {(id) => <input id={id} value={brUrl} onChange={(event) => setBrUrl(event.target.value)} className="clay-input" placeholder="https://t.me/seubot" />}
        </Field>
        <Field label="Destino fora do Brasil">
          {(id) => <input id={id} list="internal-paths" value={intlUrl} onChange={(event) => setIntlUrl(event.target.value)} className="clay-input" placeholder="/priv-en5" />}
        </Field>
      </div>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="clay-btn">
          Adicionar
        </button>
        <button type="button" onClick={onCancel} className="clay-btn-soft">
          Cancelar
        </button>
      </div>
    </form>
  )
}

export function InternalPaths({ pages }: { pages: SalesPage[] }) {
  return (
    <datalist id="internal-paths">
      {pages.map((page) => (
        <option key={page.slug} value={pagePath(page)} />
      ))}
    </datalist>
  )
}

const shortUrl = (url: string) => url.replace(/^https?:\/\//, "")

export function LinkTile({
  item,
  onOpen,
  onToggle,
}: {
  item: Redirector
  onOpen: () => void
  onToggle: (active: boolean) => void
}) {
  return (
    <div className={cn("clay admin-rise relative w-64", !item.active && "opacity-70")}>
      <button type="button" onClick={onOpen} aria-label={`Editar ${item.name}`} className="flex w-full flex-col gap-3 p-4 text-left">
        <span className="min-w-0 pr-16">
          <span className="font-display block truncate text-lg leading-tight font-bold">{item.name}</span>
          <span className="block truncate text-sm text-ink/60">
            {redirectorPath(item)} · {item.active ? "Ativo" : "Desligado"}
          </span>
        </span>
        <span className="clay-inset flex flex-col gap-1.5 px-3 py-2.5 text-sm">
          <span className="flex min-w-0 items-center gap-2">
            <Flag code="BR" className="h-4 w-6 shrink-0" />
            <span className="truncate">{shortUrl(item.brUrl)}</span>
          </span>
          <span className="flex min-w-0 items-center gap-2">
            <Globe className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{shortUrl(item.intlUrl)}</span>
          </span>
        </span>
      </button>
      <div className="absolute top-3 right-3">
        <ClaySwitch checked={item.active} onChange={onToggle} label={`Link ${item.name} ativo`} />
      </div>
    </div>
  )
}

export function LinkEditor({
  item,
  onChange,
  onRemove,
}: {
  item: Redirector
  onChange: (patch: Partial<Redirector>) => void
  onRemove: () => void
}) {
  const [confirmRemove, setConfirmRemove] = useState(false)

  return (
    <>
      <div className="clay flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="font-display text-lg font-bold">{item.active ? "Link ativo" : "Link desligado"}</p>
          <a href={redirectorPath(item)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-semibold text-jade">
            <ExternalLink className="size-4" aria-hidden="true" />
            Testar {redirectorPath(item)}
          </a>
        </div>
        <ClaySwitch checked={item.active} onChange={(active) => onChange({ active })} label={`Link ${item.name} ativo`} />
      </div>

      <Field label="Nome">
        {(id) => <input id={id} value={item.name} onChange={(event) => onChange({ name: event.target.value })} className="clay-input" />}
      </Field>
      <Field label="Quem está no Brasil vai para" hint="Link https:// ou caminho começando com /.">
        {(id) => <input id={id} list="internal-paths" value={item.brUrl} onChange={(event) => onChange({ brUrl: event.target.value })} className="clay-input" />}
      </Field>
      <Field label="Quem está fora do Brasil vai para" hint="Normalmente uma página de venda.">
        {(id) => <input id={id} list="internal-paths" value={item.intlUrl} onChange={(event) => onChange({ intlUrl: event.target.value })} className="clay-input" />}
      </Field>

      <div className="border-t border-ink/10 pt-4">
        {item.builtin ? (
          <p className="text-sm text-ink/55">Link original: dá para desligar, mas não remover.</p>
        ) : confirmRemove ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="w-full text-sm font-semibold text-red-800">Remover este link para sempre?</p>
            <button type="button" onClick={() => setConfirmRemove(false)} className="clay-btn-soft">
              Manter
            </button>
            <button type="button" onClick={onRemove} className="clay-btn">
              Sim, remover
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmRemove(true)} className="clay-btn-soft text-red-800">
            <Trash2 className="size-4" aria-hidden="true" />
            Remover link
          </button>
        )}
      </div>
    </>
  )
}
