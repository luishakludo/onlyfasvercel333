"use client"

import { useEffect, useId, useState } from "react"
import { cn } from "@/lib/utils"

export function ClaySwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="clay-switch"
    />
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (next: T) => void
  label: string
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={cn("clay-tray max-w-full overflow-x-auto", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: string
  children: (id: string) => React.ReactNode
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-ink/75">
        {label}
      </label>
      {children(id)}
      {hint ? <p className="text-sm text-ink/55">{hint}</p> : null}
    </div>
  )
}

function parseNumber(text: string) {
  const normalized = text.replace(",", ".").trim()
  if (normalized === "") return undefined
  const value = Number(normalized)
  return Number.isFinite(value) ? value : undefined
}

export function NumberInput({
  id,
  value,
  onChange,
  placeholder,
  prefix,
}: {
  id?: string
  value: number | undefined
  onChange: (next: number | undefined) => void
  placeholder?: string
  prefix?: string
}) {
  const [text, setText] = useState(value === undefined ? "" : String(value))

  useEffect(() => {
    if (parseNumber(text) !== value) setText(value === undefined ? "" : String(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <div className="relative">
      {prefix ? (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-ink/50">
          {prefix}
        </span>
      ) : null}
      <input
        id={id}
        inputMode="decimal"
        value={text}
        placeholder={placeholder}
        onChange={(event) => {
          setText(event.target.value)
          onChange(parseNumber(event.target.value))
        }}
        className="clay-input"
  style={prefix ? { paddingLeft: `${prefix.length * 0.6 + 1.5}rem` } : undefined}
      />
    </div>
  )
}

export function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="clay-inset px-4 py-6 text-center text-sm text-ink/60">{children}</p>
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-2xl bg-red-100/70 px-4 py-3 text-sm font-medium text-red-900">
      {children}
    </p>
  )
}
