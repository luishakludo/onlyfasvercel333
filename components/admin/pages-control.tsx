"use client"

import { useState } from "react"
import { ExternalLink, Plus, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { BUILTIN_PAGES, DEFAULT_DOWNSELLS, DEFAULT_PRICES, defaultCreator } from "@/lib/admin/defaults"
import { TEMPLATES, defaultMedia, resolveAssets } from "@/lib/admin/templates"
import { resolveLook } from "@/lib/admin/look"
import { OFFER_KEYS, pagePath, type DownsellKey, type OfferKey, type OfferPrice, type PageDesign, type SalesPage, type TemplateId } from "@/lib/admin/types"
import { STRIPE_CURRENCIES, currencyLabel } from "@/lib/pricing/currencies"
import { ClaySwitch, ErrorNote, Field, NumberInput, Segmented } from "./clay"
import { PageMediaEditor } from "./page-media-editor"
import { DeliverablesEditor } from "./members/deliverables-editor"
import { DeliveryEditor } from "./members/delivery-editor"
import { SubscribersList } from "./members/subscribers-list"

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

type VisualKind = "priv-en" | "page" | "page3"

const VISUAL_OPTIONS: { value: VisualKind; label: string; hint: string; baseSlug: string }[] = [
  { value: "priv-en", label: "priv-en", hint: "Visual das páginas priv-en (checkout pelo Stripe).", baseSlug: "priv-en5" },
  { value: "page", label: "page", hint: "Visual da page, com checkout próprio e ofertas de desconto.", baseSlug: "page" },
  { value: "page3", label: "page3", hint: "Visual da page3, com os mesmos ajustes e preços dela.", baseSlug: "page3" },
]

export function NewPageForm({
  usedSlugs,
  basePages,
  onAdd,
  onCancel,
}: {
  usedSlugs: Set<string>
  basePages: SalesPage[]
  onAdd: (page: SalesPage) => void
  onCancel: () => void
}) {
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [visual, setVisual] = useState<VisualKind>("page3")
  const [error, setError] = useState("")
  const visualOption = VISUAL_OPTIONS.find((option) => option.value === visual) ?? VISUAL_OPTIONS[0]

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const finalSlug = slugify(slug || name)
    if (!name.trim()) return setError("Dê um nome para a página.")
    if (!SLUG_RE.test(finalSlug)) return setError("O endereço precisa ter de 2 a 40 letras minúsculas, números ou hífen.")
    if (usedSlugs.has(finalSlug)) return setError(`O endereço "${finalSlug}" já está em uso.`)

    const base =
      basePages.find((page) => page.slug === visualOption.baseSlug) ??
      BUILTIN_PAGES.find((page) => page.slug === visualOption.baseSlug) ??
      BUILTIN_PAGES[0]
    const template = base.template
    const copiesBase = base.design === "inpriv"
    onAdd({
      slug: finalSlug,
      name: name.trim(),
      active: true,
      builtin: false,
      template,
      design: base.design,
      look: copiesBase ? resolveLook(base.slug, base.look) : undefined,
      media: copiesBase ? structuredClone(resolveAssets(base)) : defaultMedia(template, finalSlug),
      creator: copiesBase ? structuredClone(base.creator ?? defaultCreator(base.slug)) : defaultCreator(CREATOR_FALLBACK_SLUG),
      prices: structuredClone(base.prices ?? DEFAULT_PRICES),
      currencyPrices: structuredClone(base.currencyPrices ?? {}),
      downsells: structuredClone(base.downsells ?? DEFAULT_DOWNSELLS),
      deliveryLink: base.deliveryLink,
      deliveryLinkBasic: base.deliveryLinkBasic,
    })
    setName("")
    setSlug("")
    setError("")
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
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">Qual visual usar?</p>
        <Segmented label="Visual da página" value={visual} options={VISUAL_OPTIONS} onChange={setVisual} />
        <p className="text-sm text-ink/60 text-pretty">{visualOption.hint}</p>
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

export function PageTile({
  page,
  onOpen,
  onToggle,
}: {
  page: SalesPage
  onOpen: () => void
  onToggle: (active: boolean) => void
}) {
  const cover = resolveAssets(page).coverImage
  return (
    <div className="clay admin-rise relative w-44 overflow-hidden sm:w-48">
      <button type="button" onClick={onOpen} aria-label={`Editar ${page.name}`} className="block w-full text-left">
        <span className="relative block aspect-[3/4] w-full bg-ink/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cover || "/placeholder.svg"}
            alt=""
            loading="lazy"
            className={cn("size-full object-cover", !page.active && "opacity-50 grayscale")}
          />
          <span className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" aria-hidden="true" />
          <span className="absolute inset-x-3 bottom-3 flex min-w-0 flex-col">
            <span className="font-display truncate text-lg leading-tight font-bold text-sand">{page.name}</span>
            <span className="truncate text-sm text-sand/80">{pagePath(page)}</span>
            <span className="mt-1 text-sm font-semibold text-sand">VIP US$ {page.prices.vip.usd}</span>
          </span>
        </span>
      </button>
      <span
        className={cn(
          "pointer-events-none absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-sm font-semibold",
          page.active ? "bg-jade text-sand" : "bg-sand/90 text-ink/70",
        )}
      >
        {page.active ? "No ar" : "Fora do ar"}
      </span>
      <div className="absolute top-2 right-2">
        <ClaySwitch checked={page.active} onChange={onToggle} label={`Página ${page.name} no ar`} />
      </div>
    </div>
  )
}

type EditorTab = "general" | "prices" | "visual" | "members"
type MembersTab = "content" | "posts" | "delivery" | "subscribers"

function PageMembers({ page }: { page: SalesPage }) {
  const [tab, setTab] = useState<MembersTab>("content")
  const pages = [{ slug: page.slug, name: page.name }]
  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label="Área de membros"
        value={tab}
        onChange={setTab}
        options={[
          { value: "content", label: "Conteúdos" },
          { value: "posts", label: "Postagens" },
          { value: "delivery", label: "Entrega" },
          { value: "subscribers", label: "Quem comprou" },
        ]}
      />
      {tab === "content" && <DeliverablesEditor key={`${page.slug}-media`} pages={pages} fixedSlug={page.slug} onlySection="media" />}
      {tab === "posts" && <DeliverablesEditor key={`${page.slug}-post`} pages={pages} fixedSlug={page.slug} onlySection="post" />}
      {tab === "delivery" && <DeliveryEditor key={page.slug} slug={page.slug} name={page.name} />}
      {tab === "subscribers" && <SubscribersList pageSlug={page.slug} />}
    </div>
  )
}

export function PageEditor({
  page,
  onChange,
  onPrice,
  onRemove,
}: {
  page: SalesPage
  onChange: (patch: Partial<SalesPage>) => void
  onPrice: (offer: OfferKey, patch: Partial<OfferPrice>) => void
  onRemove: () => void
}) {
  const [tab, setTab] = useState<EditorTab>("general")
  const [confirmRemove, setConfirmRemove] = useState(false)

  return (
    <>
      <div className="clay flex items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="font-display text-lg font-bold">{page.active ? "Página no ar" : "Página fora do ar"}</p>
          <a href={pagePath(page)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm font-semibold text-jade">
            <ExternalLink className="size-4" aria-hidden="true" />
            Abrir {pagePath(page)}
          </a>
        </div>
        <ClaySwitch checked={page.active} onChange={(active) => onChange({ active })} label={`Página ${page.name} no ar`} />
      </div>

      <Segmented
        label="Seção"
        value={tab}
        onChange={setTab}
        options={[
          { value: "general", label: "Geral" },
          { value: "prices", label: "Preços" },
          { value: "visual", label: "Fotos e vídeos" },
          { value: "members", label: "Membros" },
        ]}
      />

      {tab === "general" ? (
        <div className="flex flex-col gap-4">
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
          <Field label="Modelo de fotos e vídeos" hint="É o ponto de partida. Você troca cada foto na aba Fotos e vídeos.">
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
          <Field label="Link de entrega (VIP e Exclusivo)" hint="Para onde a pessoa vai depois de pagar.">
            {(id) => <input id={id} type="url" value={page.deliveryLink} onChange={(event) => onChange({ deliveryLink: event.target.value })} className="clay-input" />}
          </Field>
          <Field label="Link de entrega (Básico)">
            {(id) => <input id={id} type="url" value={page.deliveryLinkBasic} onChange={(event) => onChange({ deliveryLinkBasic: event.target.value })} className="clay-input" />}
          </Field>

          <div className="border-t border-ink/10 pt-4">
            {page.builtin ? (
              <p className="text-sm text-ink/55">Página original: dá para tirar do ar, mas não remover.</p>
            ) : confirmRemove ? (
              <div className="flex flex-wrap items-center gap-2">
                <p className="w-full text-sm font-semibold text-red-800">Remover esta página para sempre?</p>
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
                Remover página
              </button>
            )}
          </div>
        </div>
      ) : null}

      {tab === "prices" ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h4 className="font-display text-base font-bold">Preços dos planos</h4>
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
          <CurrencyPricesEditor page={page} onChange={onChange} />
          {page.design === "inpriv" ? <DownsellsEditor page={page} onChange={onChange} /> : null}
        </div>
      ) : null}

      {tab === "visual" ? <PageMediaEditor page={page} onChange={onChange} /> : null}

      {tab === "members" ? <PageMembers page={page} /> : null}
    </>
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
