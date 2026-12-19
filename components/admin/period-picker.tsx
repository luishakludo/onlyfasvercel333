"use client"

import { CalendarDays } from "lucide-react"
import { cn } from "@/lib/utils"
import type { MetricsRange, Period } from "@/lib/admin/types"

const PRESETS: { value: MetricsRange; label: string }[] = [
  { value: "today", label: "Hoje" },
  { value: "yesterday", label: "Ontem" },
  { value: "3d", label: "3 dias" },
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" },
  { value: "all", label: "Tudo" },
]

export function todayInBrazil() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" })
}

const chip = (active: boolean) =>
  cn(
    "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors",
    active ? "bg-jade text-sand" : "clay-inset text-ink/70 active:scale-[0.97]",
  )

/** Escolha de período em botões, com calendário para um dia ou um intervalo. Sem rolagem lateral. */
export function PeriodPicker({ value, onChange }: { value: Period; onChange: (next: Period) => void }) {
  const today = todayInBrazil()
  const custom = value.range === "custom"

  return (
    <div className="flex flex-col gap-2.5">
      <div role="group" aria-label="Período" className="flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => (
          <button
            key={preset.value}
            type="button"
            aria-pressed={value.range === preset.value}
            onClick={() => onChange({ range: preset.value })}
            className={chip(value.range === preset.value)}
          >
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={custom}
          onClick={() => onChange({ range: "custom", from: value.from ?? today, to: value.to ?? today })}
          className={chip(custom)}
        >
          <CalendarDays className="size-4" aria-hidden="true" />
          Datas
        </button>
      </div>

      {custom ? (
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-sm font-semibold text-ink/65">
            De
            <input
              type="date"
              value={value.from ?? today}
              max={value.to ?? today}
              onChange={(event) => event.target.value && onChange({ ...value, from: event.target.value, to: value.to && value.to >= event.target.value ? value.to : event.target.value })}
              className="clay-inset h-11 w-full min-w-0 bg-transparent px-3 text-base font-medium text-ink"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold text-ink/65">
            Até
            <input
              type="date"
              value={value.to ?? today}
              min={value.from}
              max={today}
              onChange={(event) => event.target.value && onChange({ ...value, to: event.target.value })}
              className="clay-inset h-11 w-full min-w-0 bg-transparent px-3 text-base font-medium text-ink"
            />
          </label>
        </div>
      ) : null}
    </div>
  )
}
