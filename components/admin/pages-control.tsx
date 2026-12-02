"use client"

import { useEffect, useState } from "react"
import { ChevronDown, ExternalLink, Plus, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { BUILTIN_PAGES, DEFAULT_PRICES } from "@/lib/admin/defaults"
import { TEMPLATES } from "@/lib/admin/templates"
import { OFFER_KEYS, pagePath, type AdminConfig, type OfferKey, type OfferPrice, type SalesPage, type TemplateId } from "@/lib/admin/types"
import { ClaySwitch, EmptyNote, ErrorNote, Field, NumberInput } from "./clay"
import { SaveBar } from "./save-bar"
import { useConfigEditor } from "./use-config-editor"

const OFFER_NAMES: Record<OfferKey, string> = { vip: "VIP", basic: "Básico", exclusive: "Exclusivo" }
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

export function PagesControl() {
  const editor = useConfigEditor("pages")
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

  const usedSlugs = new Set([...draft.map((page) => page.slug), ...config.redirectors.map((redirector) => redirector.slug)])

  const updatePage = (slug: string, patch: Partial<SalesPage>) =>
    setDraft(draft.map((page) => (page.slug === slug ? { ...page, ...patch } : page)))

  const updatePrice = (slug: string, offer: OfferKey, patch: Partial<OfferPrice>) =>
    setDraft(
      draft.map((page) =>
        page.slug === slug ? { ...page, prices: { ...page.prices, [offer]: { ...page.prices[offer], ...patch } } } : page,
      ),
    )

  const addPage = (page: SalesPage) => {
    setDraft([...draft, page])
    setNewSlug(page.slug)
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-display hidden text-3xl font-bold lg:block">Páginas de venda</h2>
        <p className="text-sm text-ink/60 text-pretty lg:mt-1">
          Mude preços, links de entrega e deixe cada página no ar ou fora do ar. Depois de mexer, toque em Salvar.
        </p>
      </div>

      <NewPageForm usedSlugs={usedSlugs} onAdd={addPage} />

      {draft.length === 0 ? (
        <EmptyNote>Nenhuma página cadastrada.</EmptyNote>
      ) : (
        <div className="flex flex-col gap-4">
          {draft.map((page) => (
            <PageCard
              key={page.slug}
              page={page}
              defaultOpen={page.slug === newSlug}
              onChange={(patch) => updatePage(page.slug, patch)}
              onPrice={(offer, patch) => updatePrice(page.slug, offer, patch)}
              onRemove={() => setDraft(draft.filter((item) => item.slug !== page.slug))}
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

function NewPageForm({ usedSlugs, onAdd }: { usedSlugs: Set<string>; onAdd: (page: SalesPage) => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [template, setTemplate] = useState<TemplateId>("priv-en5")
  const [error, setError] = useState("")

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const finalSlug = slugify(slug || name)
    if (!name.trim()) return setError("Dê um nome para a página.")
    if (!SLUG_RE.test(finalSlug)) return setError("O endereço precisa ter de 2 a 40 letras minúsculas, números ou hífen.")
    if (usedSlugs.has(finalSlug)) return setError(`O endereço "${finalSlug}" já está em uso.`)

    const base = BUILTIN_PAGES.find((page) => page.slug === template) ?? BUILTIN_PAGES[0]
    onAdd({
      slug: finalSlug,
      name: name.trim(),
      active: true,
      builtin: false,
      template,
      prices: structuredClone(DEFAULT_PRICES),
      deliveryLink: base.deliveryLink,
      deliveryLinkBasic: base.deliveryLinkBasic,
    })
    setName("")
    setSlug("")
    setError("")
    setOpen(false)
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="clay-btn-soft w-full sm:w-fit">
        <Plus className="size-4" aria-hidden="true" />
        Nova página de venda
      </button>
    )
  }

  return (
    <form onSubmit={submit} className="clay flex flex-col gap-4 p-4 sm:p-5">
      <h3 className="font-display text-lg font-bold">Nova página de venda</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nome">
          {(id) => <input id={id} value={name} onChange={(event) => setName(event.target.value)} className="clay-input" placeholder="Ex.: Oferta Marina" />}
        </Field>
        <Field label="Endereço" hint={`Ficará em /p/${slugify(slug || name) || "endereco"}`}>
          {(id) => (
            <input id={id} value={slug} onChange={(event) => setSlug(event.target.value)} className="clay-input" placeholder={slugify(name) || "marina"} />
          )}
        </Field>
      </div>
      <Field label="Visual da página">
        {(id) => (
          <select id={id} value={template} onChange={(event) => setTemplate(event.target.value as TemplateId)} className="clay-input">
            {(Object.keys(TEMPLATES) as TemplateId[]).map((key) => (
              <option key={key} value={key}>
                {TEMPLATES[key].label}
              </option>
            ))}
          </select>
        )}
      </Field>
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

function PageCard({
  page,
  defaultOpen,
  onChange,
  onPrice,
  onRemove,
}: {
  page: SalesPage
  defaultOpen: boolean
  onChange: (patch: Partial<SalesPage>) => void
  onPrice: (offer: OfferKey, patch: Partial<OfferPrice>) => void
  onRemove: () => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const panelId = `page-${page.slug}`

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
            <span className="font-display block truncate text-lg font-bold">{page.name}</span>
            <span className="block truncate text-sm text-ink/60">
              {pagePath(page)} · {page.active ? "No ar" : "Fora do ar"}
            </span>
          </span>
          <ChevronDown className={cn("size-5 shrink-0 text-ink/55 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>
        <ClaySwitch checked={page.active} onChange={(active) => onChange({ active })} label={`Página ${page.name} no ar`} />
      </div>

      {open ? (
        <div id={panelId} className="flex flex-col gap-5 border-t border-ink/5 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome">
              {(id) => <input id={id} value={page.name} onChange={(event) => onChange({ name: event.target.value })} className="clay-input" />}
            </Field>
            <Field label="Visual da página">
              {(id) => (
                <select id={id} value={page.template} disabled={page.builtin} onChange={(event) => onChange({ template: event.target.value as TemplateId })} className="clay-input">
                  {(Object.keys(TEMPLATES) as TemplateId[]).map((key) => (
                    <option key={key} value={key}>
                      {TEMPLATES[key].label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          </div>

          <div className="flex flex-col gap-3">
            <h4 className="font-display text-base font-bold">Preços</h4>
            {OFFER_KEYS.map((offer) => (
              <fieldset key={offer} className="clay-inset flex flex-col gap-3 p-3 sm:p-4">
                <legend className="sr-only">Plano {OFFER_NAMES[offer]}</legend>
                <p className="text-[15px] font-bold">{OFFER_NAMES[offer]}</p>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="US$">
                    {(id) => <NumberInput id={id} prefix="$" value={page.prices[offer].usd} onChange={(usd) => onPrice(offer, { usd: usd ?? 0 })} />}
                  </Field>
                  <Field label="R$">
                    {(id) => <NumberInput id={id} prefix="R$" value={page.prices[offer].brl} onChange={(brl) => onPrice(offer, { brl: brl ?? 0 })} />}
                  </Field>
                  <Field label="De (US$)">
                    {(id) => <NumberInput id={id} prefix="$" value={page.prices[offer].oldUsd} placeholder="opcional" onChange={(oldUsd) => onPrice(offer, { oldUsd })} />}
                  </Field>
                </div>
              </fieldset>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Link de entrega (VIP e Exclusivo)" hint="Para onde a pessoa vai depois de pagar.">
              {(id) => <input id={id} type="url" value={page.deliveryLink} onChange={(event) => onChange({ deliveryLink: event.target.value })} className="clay-input" />}
            </Field>
            <Field label="Link de entrega (Básico)">
              {(id) => <input id={id} type="url" value={page.deliveryLinkBasic} onChange={(event) => onChange({ deliveryLinkBasic: event.target.value })} className="clay-input" />}
            </Field>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <a href={pagePath(page)} target="_blank" rel="noreferrer" className="clay-btn-soft">
              <ExternalLink className="size-4" aria-hidden="true" />
              Abrir página
            </a>
            {page.builtin ? (
              <p className="text-sm text-ink/55">Página original: dá para desligar, mas não remover.</p>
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

export type { AdminConfig }
