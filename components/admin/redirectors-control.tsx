"use client"

import { useEffect, useState } from "react"
import { ChevronDown, ExternalLink, Plus, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { pagePath, redirectorPath, type Redirector } from "@/lib/admin/types"
import { ClaySwitch, EmptyNote, ErrorNote, Field } from "./clay"
import { SaveBar } from "./save-bar"
import { useConfigEditor } from "./use-config-editor"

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

export function RedirectorsControl() {
  const editor = useConfigEditor("redirectors")
  const { draft, setDraft, config } = editor
  const [justSaved, setJustSaved] = useState(false)
  const [newSlug, setNewSlug] = useState<string | null>(null)

  useEffect(() => {
    if (editor.savedAt) {
      setJustSaved(true)
      const timer = setTimeout(() => setJustSaved(false), 4000)
      return () => clearTimeout(timer)
    }
  }, [editor.savedAt])

  if (editor.loadError) return <ErrorNote>{editor.loadError.message}</ErrorNote>
  if (!draft || !config) return <div className="clay-inset h-48 animate-pulse" />

  const usedSlugs = new Set([...draft.map((item) => item.slug), ...config.pages.map((page) => page.slug)])
  const internalPaths = config.pages.map((page) => pagePath(page))

  const update = (slug: string, patch: Partial<Redirector>) =>
    setDraft(draft.map((item) => (item.slug === slug ? { ...item, ...patch } : item)))

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-display hidden text-3xl font-bold lg:block">Redirecionadores</h2>
        <p className="text-sm text-ink/60 text-pretty lg:mt-1">
          Cada link manda quem é do Brasil para um destino e quem é de fora para outro. Depois de mexer, toque em Salvar.
        </p>
      </div>

      <NewRedirectorForm
        usedSlugs={usedSlugs}
        onAdd={(item) => {
          setDraft([...draft, item])
          setNewSlug(item.slug)
        }}
      />

      <datalist id="internal-paths">
        {internalPaths.map((path) => (
          <option key={path} value={path} />
        ))}
      </datalist>

      {draft.length === 0 ? (
        <EmptyNote>Nenhum redirecionador cadastrado.</EmptyNote>
      ) : (
        <div className="flex flex-col gap-4">
          {draft.map((item) => (
            <RedirectorCard
              key={item.slug}
              item={item}
              defaultOpen={item.slug === newSlug}
              onChange={(patch) => update(item.slug, patch)}
              onRemove={() => setDraft(draft.filter((other) => other.slug !== item.slug))}
            />
          ))}
        </div>
      )}

      <SaveBar
        dirty={editor.dirty}
        saving={editor.saving}
        error={editor.saveError}
        justSaved={justSaved}
        onSave={editor.save}
        onDiscard={editor.discard}
      />
    </div>
  )
}

function NewRedirectorForm({ usedSlugs, onAdd }: { usedSlugs: Set<string>; onAdd: (item: Redirector) => void }) {
  const [open, setOpen] = useState(false)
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
    setOpen(false)
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="clay-btn-soft w-full sm:w-fit">
        <Plus className="size-4" aria-hidden="true" />
        Novo redirecionador
      </button>
    )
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
        <button type="button" onClick={() => setOpen(false)} className="clay-btn-soft">
          Cancelar
        </button>
      </div>
    </form>
  )
}

function RedirectorCard({
  item,
  defaultOpen,
  onChange,
  onRemove,
}: {
  item: Redirector
  defaultOpen: boolean
  onChange: (patch: Partial<Redirector>) => void
  onRemove: () => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const panelId = `redirector-${item.slug}`

  return (
    <article className="clay flex min-w-0 flex-col">
      <div className="flex items-center gap-3 p-4 sm:p-5">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="font-display block truncate text-lg font-bold">{item.name}</span>
            <span className="block truncate text-sm text-ink/60">
              {redirectorPath(item)} · {item.active ? "Ativo" : "Desligado"}
            </span>
          </span>
          <ChevronDown className={cn("size-5 shrink-0 text-ink/55 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>
        <ClaySwitch checked={item.active} onChange={(active) => onChange({ active })} label={`Redirecionador ${item.name} ativo`} />
      </div>

      {open ? (
        <div id={panelId} className="flex flex-col gap-5 border-t border-ink/5 p-4 sm:p-5">
          <Field label="Nome">
            {(id) => <input id={id} value={item.name} onChange={(event) => onChange({ name: event.target.value })} className="clay-input" />}
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Destino no Brasil" hint="Link https:// ou caminho começando com /.">
              {(id) => <input id={id} list="internal-paths" value={item.brUrl} onChange={(event) => onChange({ brUrl: event.target.value })} className="clay-input" />}
            </Field>
            <Field label="Destino fora do Brasil" hint="Normalmente uma página de venda.">
              {(id) => <input id={id} list="internal-paths" value={item.intlUrl} onChange={(event) => onChange({ intlUrl: event.target.value })} className="clay-input" />}
            </Field>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <a href={redirectorPath(item)} target="_blank" rel="noreferrer" className="clay-btn-soft">
              <ExternalLink className="size-4" aria-hidden="true" />
              Testar link
            </a>
            {item.builtin ? (
              <p className="text-sm text-ink/55">Link original: dá para desligar, mas não remover.</p>
            ) : confirmRemove ? (
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirmRemove(false)} className="clay-btn-soft">
                  Manter
                </button>
                <button type="button" onClick={onRemove} className="clay-btn !bg-none !bg-red-700 !border-red-900/40">
                  Confirmar remoção
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmRemove(true)} className="clay-btn-soft text-red-800">
                <Trash2 className="size-4" aria-hidden="true" />
                Remover
              </button>
            )}
          </div>
        </div>
      ) : null}
    </article>
  )
}
