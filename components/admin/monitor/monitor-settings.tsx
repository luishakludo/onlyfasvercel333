"use client"

import { useState } from "react"
import { Settings2 } from "lucide-react"
import type { LeadEvent, MonitorConfig, MonitorRow } from "@/lib/monitor/types"
import { RESEND_OPTIONS, THRESHOLD_OPTIONS } from "@/lib/monitor/types"
import { ClaySwitch, ErrorNote, Field, Segmented } from "../clay"
import { formatDuration } from "./use-monitor"

const EVENT_OPTIONS: { value: LeadEvent; label: string }[] = [
  { value: "view", label: "Visualização" },
  { value: "click", label: "Clique" },
  { value: "checkout", label: "Checkout" },
]

function SwitchRow({
  title,
  hint,
  checked,
  onChange,
}: {
  title: string
  hint: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-ink/60">{hint}</p>
      </div>
      <ClaySwitch checked={checked} onChange={onChange} label={title} />
    </div>
  )
}

export function MonitorSettings({
  config,
  rows,
  onSave,
}: {
  config: MonitorConfig
  rows: MonitorRow[]
  onSave: (patch: Partial<MonitorConfig>) => Promise<void>
}) {
  const [error, setError] = useState<string | null>(null)

  async function save(patch: Partial<MonitorConfig>) {
    setError(null)
    try {
      await onSave(patch)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar.")
    }
  }

  function toggleSlug(slug: string) {
    const slugs = config.slugs.includes(slug) ? config.slugs.filter((s) => s !== slug) : [...config.slugs, slug]
    void save({ slugs })
  }

  return (
    <section aria-labelledby="monitor-settings" className="clay flex flex-col gap-5 p-5">
      <div className="flex items-center gap-3">
        <span className="clay-chip clay-chip-honey">
          <Settings2 className="size-5 text-honey" aria-hidden="true" />
        </span>
        <h2 id="monitor-settings" className="font-display text-lg font-bold">
          Configurações
        </h2>
      </div>

      <SwitchRow
        title="Monitoramento ligado"
        hint="Desligado, nenhum alerta é criado ou enviado."
        checked={config.enabled}
        onChange={(enabled) => void save({ enabled })}
      />
      <SwitchRow
        title="Notificações no celular"
        hint="Envia o alerta para os aparelhos conectados."
        checked={config.pushEnabled}
        onChange={(pushEnabled) => void save({ pushEnabled })}
      />

      <Field label="Alertar depois de" hint="Tempo sem novos leads até avisar.">
        {() => (
          <Segmented
            label="Tempo sem leads"
            value={String(config.thresholdMinutes)}
            options={THRESHOLD_OPTIONS.map((v) => ({ value: String(v), label: formatDuration(v) }))}
            onChange={(v) => void save({ thresholdMinutes: Number(v) })}
          />
        )}
      </Field>

      <Field label="Repetir o aviso" hint="Enquanto a página continuar sem leads.">
        {() => (
          <Segmented
            label="Repetir aviso"
            value={String(config.resendMinutes)}
            options={RESEND_OPTIONS.map((v) => ({ value: String(v), label: v === 0 ? "Nunca" : `a cada ${formatDuration(v)}` }))}
            onChange={(v) => void save({ resendMinutes: Number(v) })}
          />
        )}
      </Field>

      <Field label="O que conta como lead" hint="Evento registrado nas páginas. Redirecionadores contam cada visita.">
        {() => (
          <Segmented
            label="Evento de lead"
            value={config.leadEvent}
            options={EVENT_OPTIONS}
            onChange={(leadEvent) => void save({ leadEvent })}
          />
        )}
      </Field>

      <Field label="Quais páginas monitorar">
        {() => (
          <Segmented
            label="Páginas monitoradas"
            value={config.mode}
            options={[
              { value: "all", label: "Todas" },
              { value: "selected", label: "Escolher" },
            ]}
            onChange={(mode) => void save({ mode })}
          />
        )}
      </Field>

      {config.mode === "selected" ? (
        <fieldset className="clay-inset flex max-h-64 flex-col gap-1 overflow-y-auto p-2">
          <legend className="sr-only">Páginas monitoradas</legend>
          {rows.map((row) => (
            <label key={row.slug} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 hover:bg-ink/5">
              <input
                type="checkbox"
                checked={config.slugs.includes(row.slug)}
                onChange={() => toggleSlug(row.slug)}
                className="size-4 accent-[var(--color-jade)]"
              />
              <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{row.name}</span>
              <span className="text-sm text-ink/50">{row.kind === "redirect" ? "redirecionador" : "página"}</span>
            </label>
          ))}
        </fieldset>
      ) : null}

      {error ? <ErrorNote>{error}</ErrorNote> : null}
    </section>
  )
}
