"use client"

import { useEffect, useMemo, useState } from "react"
import useSWR from "swr"
import { ExternalLink, Plus, Save, Trash2, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { DEFAULT_PRICES } from "@/lib/painel/defaults"
import { TEMPLATES } from "@/lib/painel/templates"
import {
  OFFER_KEYS,
  pagePath,
  redirectorPath,
  type OfferKey,
  type PainelConfig,
  type Redirector,
  type SalesPage,
  type TemplateId,
} from "@/lib/painel/types"
import { fetcher } from "./format"

const OFFER_NAMES: Record<OfferKey, string> = { vip: "VIP", basic: "Básico", exclusive: "Exclusivo" }

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
}

export function ControlPanel() {
  const { data, error, mutate } = useSWR<PainelConfig>("/api/painel/config", fetcher, { revalidateOnFocus: false })
  const [draft, setDraft] = useState<PainelConfig | null>(null)
  const [status, setStatus] = useState<{ type: "ok" | "error"; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (data && !draft) setDraft(structuredClone(data))
  }, [data, draft])

  const dirty = useMemo(() => !!data && !!draft && JSON.stringify(data) !== JSON.stringify(draft), [data, draft])

  if (error) return <p role="alert" className="text-sm text-destructive">{error.message}</p>
  if (!draft) return <div className="h-96 animate-pulse rounded-xl bg-card" />

  const updatePage = (index: number, patch: Partial<SalesPage>) =>
    setDraft((d) => d && { ...d, pages: d.pages.map((p, i) => (i === index ? { ...p, ...patch } : p)) })
  const updateRedirector = (index: number, patch: Partial<Redirector>) =>
    setDraft((d) => d && { ...d, redirectors: d.redirectors.map((r, i) => (i === index ? { ...r, ...patch } : r)) })

  function addPage() {
    setDraft((d) => {
      if (!d) return d
      const base = d.pages[0]
      let n = d.pages.length + 1
      while (d.pages.some((p) => p.slug === `modelo-${n}`)) n++
      const page: SalesPage = {
        slug: `modelo-${n}`,
        name: `Novo modelo ${n}`,
        active: true,
        builtin: false,
        template: base?.template ?? "priv-en5",
        prices: structuredClone(base?.prices ?? DEFAULT_PRICES),
        deliveryLink: base?.deliveryLink ?? "https://t.me/",
        deliveryLinkBasic: base?.deliveryLinkBasic ?? "https://t.me/",
      }
      return { ...d, pages: [...d.pages, page] }
    })
  }

  function addRedirector() {
    setDraft((d) => {
      if (!d) return d
      let n = d.redirectors.length + 1
      while (d.redirectors.some((r) => r.slug === `link-${n}`)) n++
      const redirector: Redirector = {
        slug: `link-${n}`,
        name: `Novo redirecionador ${n}`,
        active: true,
        builtin: false,
        brUrl: "https://",
        intlUrl: "https://",
      }
      return { ...d, redirectors: [...d.redirectors, redirector] }
    })
  }

  async function save() {
    if (!draft) return
    setSaving(true)
    setStatus(null)
    const res = await fetch("/api/painel/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    }).catch(() => null)
    const body = await res?.json().catch(() => null)
    setSaving(false)
    if (!res?.ok) {
      setStatus({ type: "error", text: body?.error ?? "Não foi possível salvar." })
      return
    }
    await mutate(body, { revalidate: false })
    setDraft(structuredClone(body))
    setStatus({ type: "ok", text: "Alterações salvas. Já estão valendo no site." })
  }

  return (
    <div className="flex flex-col gap-8 pb-24">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-balance">Controle</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Edite preços, crie páginas de venda e configure para onde cada redirecionador manda quem é do Brasil e quem é de fora.
        </p>
      </div>

      <section className="flex flex-col gap-4" aria-labelledby="pages-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="pages-heading" className="text-lg font-semibold">Páginas de venda</h2>
          <Button variant="outline" size="sm" onClick={addPage} className="gap-2">
            <Plus className="size-4" aria-hidden="true" />
            Nova página
          </Button>
        </div>
        <div className="flex flex-col gap-4">
          {draft.pages.map((page, index) => (
            <PageCard
              key={index}
              page={page}
              onChange={(patch) => updatePage(index, patch)}
              onDelete={() => setDraft((d) => d && { ...d, pages: d.pages.filter((_, i) => i !== index) })}
            />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="redir-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="redir-heading" className="text-lg font-semibold">Redirecionadores</h2>
          <Button variant="outline" size="sm" onClick={addRedirector} className="gap-2">
            <Plus className="size-4" aria-hidden="true" />
            Novo redirecionador
          </Button>
        </div>
        <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
          {draft.redirectors.map((r, index) => (
            <RedirectorRow
              key={index}
              redirector={r}
              onChange={(patch) => updateRedirector(index, patch)}
              onDelete={() => setDraft((d) => d && { ...d, redirectors: d.redirectors.filter((_, i) => i !== index) })}
            />
          ))}
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 backdrop-blur lg:left-[238px]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p
            role="status"
            className={`text-sm ${status?.type === "error" ? "text-destructive" : status ? "text-primary" : "text-muted-foreground"}`}
          >
            {status?.text ?? (dirty ? "Você tem alterações não salvas." : "Tudo salvo.")}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" disabled={!dirty || saving} onClick={() => data && setDraft(structuredClone(data))} className="gap-2">
              <Undo2 className="size-4" aria-hidden="true" />
              Descartar
            </Button>
            <Button disabled={!dirty || saving} onClick={save} className="gap-2">
              <Save className="size-4" aria-hidden="true" />
              {saving ? "Salvando..." : "Salvar alterações"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function PageCard({ page, onChange, onDelete }: { page: SalesPage; onChange: (patch: Partial<SalesPage>) => void; onDelete: () => void }) {
  const id = `page-${page.slug}`
  const setPrice = (offer: OfferKey, field: "usd" | "brl" | "oldUsd", value: string) =>
    onChange({
      prices: {
        ...page.prices,
        [offer]: { ...page.prices[offer], [field]: value === "" && field === "oldUsd" ? undefined : Number(value) },
      },
    })

  return (
    <article className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold">{page.name || "Sem nome"}</h3>
          <a
            href={pagePath(page)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 font-mono text-xs text-muted-foreground hover:text-foreground"
          >
            {pagePath(page)}
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Switch id={`${id}-active`} checked={page.active} onCheckedChange={(active) => onChange({ active })} />
            <Label htmlFor={`${id}-active`} className="text-sm">{page.active ? "Ativa" : "Pausada"}</Label>
          </div>
          {!page.builtin && (
            <Button variant="ghost" size="icon" onClick={onDelete} aria-label={`Excluir ${page.name}`}>
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Nome" htmlFor={`${id}-name`}>
          <Input id={`${id}-name`} value={page.name} onChange={(e) => onChange({ name: e.target.value })} />
        </Field>
        <Field label="Endereço" htmlFor={`${id}-slug`} hint={page.builtin ? "Página original, endereço fixo." : `Fica em /p/${page.slug}`}>
          <Input
            id={`${id}-slug`}
            value={page.slug}
            disabled={page.builtin}
            onChange={(e) => onChange({ slug: slugify(e.target.value) })}
            className="font-mono"
          />
        </Field>
        <Field label="Visual (fotos e textos)" htmlFor={`${id}-template`}>
          <Select value={page.template} onValueChange={(v) => onChange({ template: v as TemplateId })}>
            <SelectTrigger id={`${id}-template`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(TEMPLATES) as TemplateId[]).map((t) => (
                <SelectItem key={t} value={t}>
                  {TEMPLATES[t].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Preços</span>
        <div className="grid gap-3 md:grid-cols-3">
          {OFFER_KEYS.map((offer) => (
            <fieldset key={offer} className="flex flex-col gap-3 rounded-lg border border-border p-3">
              <legend className="px-1 text-xs font-medium text-primary">{OFFER_NAMES[offer]}</legend>
              <div className="grid grid-cols-3 gap-2">
                <PriceInput id={`${id}-${offer}-usd`} label="Dólar" value={page.prices[offer].usd} onChange={(v) => setPrice(offer, "usd", v)} />
                <PriceInput id={`${id}-${offer}-brl`} label="Real" value={page.prices[offer].brl} onChange={(v) => setPrice(offer, "brl", v)} />
                <PriceInput
                  id={`${id}-${offer}-old`}
                  label="De (riscado)"
                  value={page.prices[offer].oldUsd}
                  onChange={(v) => setPrice(offer, "oldUsd", v)}
                />
              </div>
            </fieldset>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Link de entrega (VIP e Exclusivo)" htmlFor={`${id}-delivery`}>
          <Input id={`${id}-delivery`} value={page.deliveryLink} onChange={(e) => onChange({ deliveryLink: e.target.value })} className="font-mono text-xs" />
        </Field>
        <Field label="Link de entrega (Básico)" htmlFor={`${id}-delivery-basic`}>
          <Input
            id={`${id}-delivery-basic`}
            value={page.deliveryLinkBasic}
            onChange={(e) => onChange({ deliveryLinkBasic: e.target.value })}
            className="font-mono text-xs"
          />
        </Field>
      </div>
    </article>
  )
}

function RedirectorRow({
  redirector: r,
  onChange,
  onDelete,
}: {
  redirector: Redirector
  onChange: (patch: Partial<Redirector>) => void
  onDelete: () => void
}) {
  const id = `redir-${r.slug}`
  return (
    <div className="flex flex-col gap-4 border-b border-border p-5 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          href={redirectorPath(r)}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1 font-mono text-sm text-muted-foreground hover:text-foreground"
        >
          {redirectorPath(r)}
          <ExternalLink className="size-3" aria-hidden="true" />
        </a>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Switch id={`${id}-active`} checked={r.active} onCheckedChange={(active) => onChange({ active })} />
            <Label htmlFor={`${id}-active`} className="text-sm">{r.active ? "Ativo" : "Pausado"}</Label>
          </div>
          {!r.builtin && (
            <Button variant="ghost" size="icon" onClick={onDelete} aria-label={`Excluir ${r.name}`}>
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Field label="Nome" htmlFor={`${id}-name`}>
          <Input id={`${id}-name`} value={r.name} onChange={(e) => onChange({ name: e.target.value })} />
        </Field>
        <Field label="Endereço" htmlFor={`${id}-slug`} hint={r.builtin ? "Original, endereço fixo." : `Fica em /r/${r.slug}`}>
          <Input
            id={`${id}-slug`}
            value={r.slug}
            disabled={r.builtin}
            onChange={(e) => onChange({ slug: slugify(e.target.value) })}
            className="font-mono"
          />
        </Field>
        <Field label="Quem é do Brasil vai para" htmlFor={`${id}-br`}>
          <Input id={`${id}-br`} value={r.brUrl} onChange={(e) => onChange({ brUrl: e.target.value })} className="font-mono text-xs" />
        </Field>
        <Field label="Quem é de fora vai para" htmlFor={`${id}-intl`}>
          <Input id={`${id}-intl`} value={r.intlUrl} onChange={(e) => onChange({ intlUrl: e.target.value })} className="font-mono text-xs" />
        </Field>
      </div>
    </div>
  )
}

function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  )
}

function PriceInput({ id, label, value, onChange }: { id: string; label: string; value?: number; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="tabular-nums"
      />
    </div>
  )
}
