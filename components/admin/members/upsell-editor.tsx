"use client"

import { Plus, Trash2 } from "lucide-react"
import { PLANS, PLAN_LABEL, type MembersConfig, type UpsellOffer } from "@/lib/members/types"
import { ClaySwitch, Field, NumberInput } from "../clay"
import { uid, type PageOption } from "./use-members-config"

function OfferEditor({ offer, pages, onChange, onRemove }: { offer: UpsellOffer; pages: PageOption[]; onChange: (next: UpsellOffer) => void; onRemove: () => void }) {
  const set = (patch: Partial<UpsellOffer>) => onChange({ ...offer, ...patch })
  const toggleShowOn = (slug: string) =>
    set({ showOn: offer.showOn.includes(slug) ? offer.showOn.filter((item) => item !== slug) : [...offer.showOn, slug] })

  return (
    <section className="clay flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ClaySwitch checked={offer.active} onChange={(active) => set({ active })} label="Oferta ativa" />
          <p className="font-semibold">{offer.title || "Nova oferta"}</p>
        </div>
        <button type="button" onClick={onRemove} className="clay-btn-icon" aria-label="Remover oferta">
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Título">{(id) => <input id={id} value={offer.title} maxLength={100} onChange={(event) => set({ title: event.target.value })} className="clay-input" />}</Field>
        <Field label="Texto do botão">{(id) => <input id={id} value={offer.buttonLabel} maxLength={60} onChange={(event) => set({ buttonLabel: event.target.value })} className="clay-input" />}</Field>
        <Field label="Descrição" className="sm:col-span-2">
          {(id) => <textarea id={id} rows={2} maxLength={300} value={offer.description} onChange={(event) => set({ description: event.target.value })} className="clay-input" />}
        </Field>
        <Field label="Imagem (URL)" className="sm:col-span-2">
          {(id) => <input id={id} value={offer.image} onChange={(event) => set({ image: event.target.value })} className="clay-input" placeholder="https://" />}
        </Field>
        <Field label="Modelo que o cliente leva" hint="Página que ele passa a acompanhar na aba Assinaturas.">
          {(id) => (
            <select id={id} value={offer.targetPage} onChange={(event) => set({ targetPage: event.target.value })} className="clay-input">
              <option value="">Escolha uma página</option>
              {pages.map((page) => (
                <option key={page.slug} value={page.slug}>
                  {page.name} ({page.slug})
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Plano liberado">
          {(id) => (
            <select id={id} value={offer.plan} onChange={(event) => set({ plan: event.target.value as UpsellOffer["plan"] })} className="clay-input">
              {PLANS.map((plan) => (
                <option key={plan} value={plan}>
                  {PLAN_LABEL[plan]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Preço em dólar">{(id) => <NumberInput id={id} prefix="$" value={offer.priceUsd} onChange={(value) => set({ priceUsd: value ?? 0 })} />}</Field>
        <Field label="Preço em real">{(id) => <NumberInput id={id} prefix="R$" value={offer.priceBrl} onChange={(value) => set({ priceBrl: value ?? 0 })} />}</Field>
        <Field label="Preço antigo em dólar" hint="Aparece riscado. Deixe 0 para ocultar.">
          {(id) => <NumberInput id={id} prefix="$" value={offer.oldPriceUsd} onChange={(value) => set({ oldPriceUsd: value ?? 0 })} />}
        </Field>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-semibold text-ink/75">Aparece depois da compra em</legend>
        <p className="text-sm text-ink/55">Nenhuma marcada = aparece em todas as páginas.</p>
        <div className="flex flex-wrap gap-2">
          {pages.map((page) => (
            <label key={page.slug} className="clay-inset flex min-h-10 cursor-pointer items-center gap-2 px-3 text-sm font-medium">
              <input type="checkbox" checked={offer.showOn.includes(page.slug)} onChange={() => toggleShowOn(page.slug)} className="size-4 accent-[var(--color-jade)]" />
              {page.name}
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  )
}

export function UpsellEditor({ upsell, pages, onChange }: { upsell: MembersConfig["upsell"]; pages: PageOption[]; onChange: (next: MembersConfig["upsell"]) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <section className="clay flex items-center justify-between gap-3 p-4">
        <div>
          <p className="font-semibold">Ofertas extras na tela de entrega</p>
          <p className="text-sm text-ink/55">Mostradas só depois do pagamento confirmado. Quem já tem o plano não vê a oferta de novo.</p>
        </div>
        <ClaySwitch checked={upsell.enabled} onChange={(enabled) => onChange({ ...upsell, enabled })} label="Ligar ofertas extras" />
      </section>

      {upsell.offers.map((offer, index) => (
        <OfferEditor
          key={offer.id}
          offer={offer}
          pages={pages}
          onChange={(next) => onChange({ ...upsell, offers: upsell.offers.map((item, at) => (at === index ? next : item)) })}
          onRemove={() => onChange({ ...upsell, offers: upsell.offers.filter((_, at) => at !== index) })}
        />
      ))}

      {upsell.offers.length < 20 && (
        <button
          type="button"
          className="clay-btn-soft self-start"
          onClick={() =>
            onChange({
              ...upsell,
              offers: [
                ...upsell.offers,
                { id: uid("o"), active: true, title: "", description: "", image: "", targetPage: "", plan: "vip", priceUsd: 0, priceBrl: 0, oldPriceUsd: 0, buttonLabel: "Quero essa oferta", showOn: [] },
              ],
            })
          }
        >
          <Plus className="size-4" aria-hidden="true" />
          Adicionar oferta
        </button>
      )}
    </div>
  )
}
