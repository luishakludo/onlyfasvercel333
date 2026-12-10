"use client"

import { Check, X } from "lucide-react"
import { useEffect } from "react"
import { PROFILE_COPY } from "@/lib/page/profile-copy"
import type { PrivLocale } from "@/lib/page/localization"
import { MediaView } from "./media-view"

type PlanDialogProps = {
  id: string
  name: string
  image?: string
  price: string
  oldPrice?: string
  lines: string[]
  locale: PrivLocale
  confirmLabel: string
  closeLabel: string
  /** Mídia 1:1 com vídeo tocando automaticamente. */
  squareMedia?: boolean
  onConfirm: () => void
  onClose: () => void
}

export function PlanDialog({ id, name, image, price, oldPrice, lines, locale, confirmLabel, closeLabel, squareMedia = false, onConfirm, onClose }: PlanDialogProps) {
  const copy = PROFILE_COPY[locale]
  const featured = id === "priv-vip"

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose()
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 px-3 pb-3 pt-6 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-dialog-title"
      onClick={onClose}
    >
      <div
        className="home-pop relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[430px] flex-col overflow-hidden rounded-[28px] bg-card text-home-ink shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="absolute right-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/75"
        >
          <X className="size-4" aria-hidden="true" />
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto">
        {image && squareMedia && (
          <div className="flex justify-center bg-black">
            <div className={featured ? "aspect-square w-[min(62%,30dvh)] shrink-0" : "aspect-square w-full shrink-0"}>
              <MediaView
                src={image}
                width={720}
                height={720}
                controls
                autoPlay
                className="h-full w-full bg-black object-cover"
              />
            </div>
          </div>
        )}
        {image && !squareMedia && (
          <MediaView
            src={image}
            width={720}
            height={288}
            controls
            className="h-52 w-full shrink-0 bg-black object-cover sm:h-60"
          />
        )}

        <div className="space-y-5 p-5 sm:p-6">
          <div>
            {featured && (
              <span className="mb-2 inline-block rounded-full bg-home-mint px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-home-mint-ink">
                {copy.bestSeller}
              </span>
            )}
            <h2 id="plan-dialog-title" className="font-display text-2xl font-extrabold leading-tight">
              {name}
            </h2>
          </div>

          <div>
            <p className="mb-2.5 text-xs font-bold uppercase tracking-[0.14em] text-home-muted">{copy.includes}</p>
            <ul className="space-y-2.5">
              {lines.map((line) => (
                <li key={line} className="flex items-start gap-2.5 text-[15px] leading-snug">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-home-accent text-white">
                    <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
        </div>

        <div className="flex shrink-0 items-end justify-between gap-3 border-t border-border bg-card px-5 py-4 sm:px-6">
          <div>
            {oldPrice && <p className="text-sm text-home-muted line-through">{oldPrice}</p>}
            <p className="font-display text-3xl font-extrabold leading-none text-home-accent-deep">{price}</p>
          </div>
          <button type="button" onClick={onConfirm} className="plan-cta rounded-full px-6 py-3.5 text-[15px] font-extrabold text-white">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
