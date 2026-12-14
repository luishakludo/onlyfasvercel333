"use client"

import { useState } from "react"
import { ChevronDown, ExternalLink, Plus, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { BUILTIN_PAGES, DEFAULT_DOWNSELLS, DEFAULT_PRICES, defaultCreator } from "@/lib/admin/defaults"
import { TEMPLATES, defaultMedia } from "@/lib/admin/templates"
import { OFFER_KEYS, pagePath, type DownsellKey, type OfferKey, type OfferPrice, type PageDesign, type SalesPage, type TemplateId } from "@/lib/admin/types"
import { STRIPE_CURRENCIES, currencyLabel } from "@/lib/pricing/currencies"
import { ClaySwitch, EmptyNote, ErrorNote, Field, NumberInput } from "./clay"
import { PageMediaEditor } from "./page-media-editor"

const OFFER_NAMES: Record<OfferKey, string> = { vip: "VIP", basic: "Básico", exclusive: "Exclusivo" }
const DOWNSELL_NAMES: Record<DownsellKey, string> = {
  vip: "Desconto no VIP",
  basic: "Desconto no Básico",
  exclusive: "Desconto no Exclusivo",
  exit: "Oferta ao tentar sair",
}
const DESIGN_NAMES: Record<PageDesign, string> = { inpriv: "In Priv (checkout próprio)", classic: "Clássico (Stripe Checkout)" }
const CREATOR_FALLBACK_SLUG = "nova-pagina"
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

export function PagesPanel({
  pages,
  otherSlugs,
  onChange,
}: {
  pages: SalesPage[]
  otherSlugs: string[]
  onChange: (pages: SalesPage[]) => void
}) {
  const [newSlug, setNewSlug] = useState<string | null>(null)
  const usedSlugs = new Set([...pages.map((page) => page.slug), ...otherSlugs])

  const updatePage = (slug: string, patch: Partial<SalesPage>) =>
    onChange(pages.map((page) => (page.slug === slug ? { ...page, ...patch } : page)))

  const updatePrice = (slug: string, offer: OfferKey, patch: Partial<OfferPrice>) =>
    onChange(
      pages.map((page) =>
        page.slug === slug ? { ...page, prices: { ...page.prices, [offer]: { ...page.prices[offer], ...patch } } } : page,
      ),
    )

  return (
    <div className="flex flex-col gap-4">
      <NewPageForm
        usedSlugs={usedSlugs}
        onAdd={(page) => {
          onChange([...pages, page])
          setNewSlug(page.slug)
        }}
      />

      {pages.length === 0 ? (
        <EmptyNote>Nenhuma página cadastrada.</EmptyNote>
      ) : (
        pages.map((page) => (
          <PageCard
            key={page.slug}
            page={page}
            defaultOpen={page.slug === newSlug}
            onChange={(patch) => updatePage(page.slug, patch)}
            onPrice={(offer, patch) => updatePrice(page.slug, offer, patch)}
            onRemove={() => onChange(pages.filter((item) => item.slug !== page.slug))}
          />
        ))
      )}
    </div>
  )
}

function NewPageForm({ usedSlugs, onAdd }: { usedSlugs: Set<string>; onAdd: (page: SalesPage) => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [template, setTemplate] = useState<TemplateId>("priv-en5")
  const [design, setDesign] = useState<PageDesign>("inpriv")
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
      design,
      media: defaultMedia(template, finalSlug),
      creator: defaultCreator(CREATOR_FALLBACK_SLUG),
      prices: structuredClone(base.prices ?? DEFAULT_PRICES),
      currencyPrices: {},
      downsells: structuredClone(DEFAULT_DOWNSELLS),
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
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Design da página">
          {(id) => (
            <select id={id} value={design} onChange={(event) => setDesign(event.target.value as PageDesign)} className="clay-input">
              {(Object.keys(DESIGN_NAMES) as PageDesign[]).map((key) => (
                <option key={key} value={key}>
                  {DESIGN_NAMES[key]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Fotos e vídeos">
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
            <Field label="Design da página">
              {(id) => (
                <select id={id} value={page.design ?? "classic"} disabled={page.builtin} onChange={(event) => onChange({ design: event.target.value as PageDesign })} className="clay-input">
                  {(Object.keys(DESIGN_NAMES) as PageDesign[]).map((key) => (
                    <option key={key} value={key}>
                      {DESIGN_NAMES[key]}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Fotos e vídeos">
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

          {page.design === "inpriv" ? <PageMediaEditor page={page} onChange={onChange} /> : null}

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

          {page.design === "inpriv" ? (
            <>
              <CurrencyPricesEditor page={page} onChange={onChange} />
              <DownsellsEditor page={page} onChange={onChange} />
            </>
          ) : null}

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

function CurrencyPricesEditor({ page, onChange }: { page: SalesPage; onChange: (patch: Partial<SalesPage>) => void }) {
  const prices = page.currencyPrices ?? {}
  const used = Object.keys(prices)
  const available = STRIPE_CURRENCIES.filter((code) => !used.includes(code))
  const [pick, setPick] = useState("")

  const setPrice = (code: string, offer: OfferKey, value: number | undefined) => {
    const row = { ...prices[code] }
    if (value && value > 0) row[offer] = value
    else delete row[offer]
    onChange({ currencyPrices: { ...prices, [code]: row } })
  }

  const remove = (code: string) => {
    const next = { ...prices }
    delete next[code]
    onChange({ currencyPrices: next })
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h4 className="font-display text-base font-bold">Preço fixo por moeda</h4>
        <p className="text-sm text-ink/60">
          Por padrão o preço é convertido do dólar para a moeda do visitante. Defina aqui um valor exato para qualquer moeda (ex.: ARS, MXN). Campo vazio = conversão automática.
        </p>
      </div>
      {used.map((code) => (
        <fieldset key={code} className="clay-inset flex flex-col gap-3 p-3 sm:p-4">
          <legend className="sr-only">Preços em {code}</legend>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[15px] font-bold">{currencyLabel(code, "pt-BR")}</p>
            <button type="button" onClick={() => remove(code)} className="clay-btn-soft text-red-800" aria-label={`Remover ${code}`}>
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {OFFER_KEYS.map((offer) => (
              <Field key={offer} label={OFFER_NAMES[offer]}>
                {(id) => (
                  <NumberInput id={id} prefix={code} value={prices[code]?.[offer]} placeholder="auto" onChange={(value) => setPrice(code, offer, value)} />
                )}
              </Field>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[200px] flex-1">
          <Field label="Adicionar moeda">
            {(id) => (
              <select id={id} value={pick} onChange={(event) => setPick(event.target.value)} className="clay-input">
                <option value="">Escolha uma moeda</option>
                {available.map((code) => (
                  <option key={code} value={code}>
                    {currencyLabel(code, "pt-BR")}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <button
          type="button"
          disabled={!pick}
          onClick={() => {
            onChange({ currencyPrices: { ...prices, [pick]: {} } })
            setPick("")
          }}
          className="clay-btn-soft disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden="true" />
          Adicionar
        </button>
      </div>
    </div>
  )
}

function DownsellsEditor({ page, onChange }: { page: SalesPage; onChange: (patch: Partial<SalesPage>) => void }) {
  const downsells = page.downsells ?? DEFAULT_DOWNSELLS
  const keys = Object.keys(DOWNSELL_NAMES) as DownsellKey[]

  const setValue = (key: DownsellKey, patch: Partial<{ usd: number; oldUsd: number }>) =>
    onChange({ downsells: { ...downsells, [key]: { ...downsells[key], ...patch } } })

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h4 className="font-display text-base font-bold">Ofertas de desconto (downsell)</h4>
        <p className="text-sm text-ink/60">Aparecem quando a pessoa fecha o checkout ou tenta sair da página. Valores em dólar; convertidos automaticamente para cada moeda.</p>
      </div>
      {keys.map((key) => (
        <fieldset key={key} className="clay-inset flex flex-col gap-3 p-3 sm:p-4">
          <legend className="sr-only">{DOWNSELL_NAMES[key]}</legend>
          <p className="text-[15px] font-bold">{DOWNSELL_NAMES[key]}</p>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Preço (US$)">
              {(id) => <NumberInput id={id} prefix="$" value={downsells[key].usd} onChange={(usd) => setValue(key, { usd: usd ?? 0 })} />}
            </Field>
            <Field label="De (US$)">
              {(id) => <NumberInput id={id} prefix="$" value={downsells[key].oldUsd} onChange={(oldUsd) => setValue(key, { oldUsd: oldUsd ?? 0 })} />}
            </Field>
          </div>
        </fieldset>
      ))}
    </div>
  )
}
