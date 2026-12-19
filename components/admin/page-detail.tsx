"use client"

import { useState } from "react"
import type { Count, PageDetail as PageDetailData } from "@/lib/admin/types"
import { EmptyNote, Segmented } from "./clay"
import { Flag } from "./flag"
import { countryName, formatInt, formatPct } from "./format"
import { Panel } from "./metric-parts"

function CountValue({ label, count, hint }: { label: string; count: Count; hint?: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="truncate text-sm text-ink/60">{label}</dt>
      <dd className="flex items-baseline gap-1.5">
        <span className="font-display text-xl leading-tight font-bold tabular-nums">{formatInt(count.total)}</span>
        <span className="text-sm text-ink/50 tabular-nums">{formatInt(count.unique)} únicos</span>
      </dd>
      {hint ? <p className="text-sm text-ink/50">{hint}</p> : null}
    </div>
  )
}

function NumberValue({ label, value, tone }: { label: string; value: number; tone?: "jade" | "honey" }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="truncate text-sm text-ink/60">{label}</dt>
      <dd
        className={
          tone === "jade"
            ? "font-display text-xl leading-tight font-bold tabular-nums text-jade"
            : "font-display text-xl leading-tight font-bold tabular-nums"
        }
      >
        {formatInt(value)}
      </dd>
    </div>
  )
}

type DetailTab = "plans" | "downsells" | "countries"

export function PageDetail({ detail }: { detail: PageDetailData }) {
  const hasCountries = detail.countries.length > 0
  const [tab, setTab] = useState<DetailTab>("plans")

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title="Resumo"
        description="Pessoas únicas contam cada visitante uma vez só, mesmo que ele clique várias vezes."
      >
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
          <CountValue label="Visualizações" count={detail.views} />
          <CountValue label="Cliques em plano" count={detail.clicks} hint={formatPct(detail.clicks.unique, detail.views.unique)} />
          <CountValue label="Foram ao checkout" count={detail.checkouts} hint={formatPct(detail.checkouts.unique, detail.clicks.unique)} />
          <CountValue label="Back redirect" count={detail.backs} />
        </dl>
      </Panel>

      <Segmented
        label="Ver detalhes de"
        value={tab}
        onChange={setTab}
        options={[
          { value: "plans", label: "Planos" },
          { value: "downsells", label: "Ofertas de saída" },
          { value: "countries", label: "Países" },
        ]}
      />

      {tab === "plans" ? (
      <Panel title="Por plano" description="Quem abriu o pop-up de cada plano e o que fez depois.">
        <ul className="grid gap-3">
          {detail.plans.map((plan) => (
            <li key={plan.id} className="clay-inset flex min-w-0 flex-col gap-3 p-4">
              <h3 className="font-display text-base font-bold">{plan.label}</h3>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-3">
                <CountValue label="Abriram" count={plan.clicks} />
                <CountValue label="Fecharam" count={plan.closes} />
                <CountValue label="Checkout" count={plan.checkouts} />
                <NumberValue label="Desistiram" value={plan.abandoned} />
                <NumberValue label="Vendas" value={plan.sales} tone="jade" />
              </dl>
            </li>
          ))}
        </ul>
      </Panel>
      ) : null}

      {tab === "downsells" ? (
      <Panel title="Ofertas de saída" description="Ofertas mostradas ao tentar sair e como as pessoas reagiram.">
        <ul className="grid gap-3">
          {detail.downsells.map((item) => (
            <li key={item.id} className="clay-inset flex min-w-0 flex-col gap-3 p-4">
              <h3 className="font-display text-base font-bold">{item.label}</h3>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-3">
                <CountValue label="Apareceu" count={item.shown} />
                <CountValue label="Recusaram" count={item.closed} />
                <CountValue label="Clicaram no plano" count={item.checkouts} />
                <NumberValue label="Desistiram" value={item.abandoned} />
                <NumberValue label="Vendas" value={item.sales} tone="jade" />
              </dl>
            </li>
          ))}
        </ul>
      </Panel>
      ) : null}

      {tab === "countries" ? (
      <Panel title="Por país" description="Visualizações, cliques e vendas de cada país.">
        {!hasCountries ? (
          <EmptyNote>Sem dados de localização neste período.</EmptyNote>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead>
                <tr className="text-ink/60">
                  <th scope="col" className="pb-2 font-semibold">País</th>
                  <th scope="col" className="pb-2 text-right font-semibold">Visualizações</th>
                  <th scope="col" className="pb-2 text-right font-semibold">Únicos</th>
                  <th scope="col" className="pb-2 text-right font-semibold">Cliques</th>
                  <th scope="col" className="pb-2 text-right font-semibold">Checkouts</th>
                  <th scope="col" className="pb-2 text-right font-semibold">Vendas</th>
                  <th scope="col" className="pb-2 text-right font-semibold">Back</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {detail.countries.map((row) => (
                  <tr key={row.country}>
                    <th scope="row" className="py-2.5 pr-3 font-semibold">
                      <span className="flex items-center gap-2.5">
                        <Flag code={row.country} className="h-4 w-6" />
                        {countryName(row.country)}
                      </span>
                    </th>
                    <td className="py-2.5 text-right tabular-nums">{formatInt(row.views.total)}</td>
                    <td className="py-2.5 text-right tabular-nums">{formatInt(row.views.unique)}</td>
                    <td className="py-2.5 text-right tabular-nums">{formatInt(row.clicks.total)}</td>
                    <td className="py-2.5 text-right tabular-nums">{formatInt(row.checkouts.total)}</td>
                    <td className="py-2.5 text-right font-bold tabular-nums text-jade">{formatInt(row.sales)}</td>
                    <td className="py-2.5 text-right tabular-nums">{formatInt(row.backs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      ) : null}
    </div>
  )
}
