"use client"

import { Children, useEffect, useRef } from "react"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

/** Uma fileira do painel: título claro em cima e o conteúdo logo abaixo. */
export function Section({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-3", className)}>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold text-balance">{title}</h2>
          {description ? <p className="text-sm text-ink/60 text-pretty">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

/** Fileira de cartões que rola de lado, como as prateleiras de uma plataforma de vídeo. */
export function Rail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <ul
      aria-label={label}
      className="-mx-4 flex snap-x snap-proximity gap-3 overflow-x-auto px-4 pt-1 pb-4 lg:-mx-1 lg:px-1 [scrollbar-width:thin]"
    >
      {Children.toArray(children).map((child, index) => (
        <li key={index} className="shrink-0 snap-start">
          {child}
        </li>
      ))}
    </ul>
  )
}

/** Painel que desliza por cima da tela para editar ou ver detalhes de uma coisa só. */
export function Overlay({
  open,
  title,
  subtitle,
  onClose,
  footer,
  children,
}: {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  footer?: React.ReactNode
  children: React.ReactNode
}) {
  const closeButton = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    closeButton.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Fechar painel"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/45 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="admin-root relative flex h-dvh w-full min-w-0 flex-col shadow-2xl sm:max-w-xl sm:rounded-l-[28px]"
      >
        <header className="flex items-center gap-3 border-b border-ink/10 px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <h2 className="font-display truncate text-xl font-bold">{title}</h2>
            {subtitle ? <p className="truncate text-sm text-ink/60">{subtitle}</p> : null}
          </div>
          <button ref={closeButton} type="button" onClick={onClose} aria-label="Fechar" className="clay-btn-soft clay-btn-icon">
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-4 sm:px-5 [&>*]:shrink-0">{children}</div>
        {footer ? (
          <footer className="border-t border-ink/10 px-4 py-3 sm:px-5" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  )
}
