"use client"

import { useEffect } from "react"
import { ArrowLeft, Check, Gift, X } from "lucide-react"
import type { OfferCopy } from "@/lib/page/profile-copy"

type PriceView = {
  now: string
  old: string
  save: string
  percent: number
}

type OfferScreenProps = {
  kind: "vip" | "basic" | "exclusive"
  copy: OfferCopy
  image: string
  price: PriceView
  onAccept: () => void
  onBack: () => void
}

function useLockScroll() {
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [])
}

function PriceBlock({ copy, price }: { copy: OfferCopy; price: PriceView }) {
  return (
    <div className="clay-well p-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-home-muted">{copy.regular}</p>
          <p className="text-lg font-bold text-home-muted line-through">{price.old}</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold uppercase tracking-wider text-home-accent-deep">{copy.today}</p>
          <p className="text-4xl font-black leading-none text-home-accent-deep">{price.now}</p>
        </div>
      </div>
      <p className="mt-3 rounded-full bg-home-accent px-3 py-2 text-center text-sm font-black text-white">
        {copy.save} {price.save} · {price.percent}%
      </p>
    </div>
  )
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 text-sm font-semibold">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-home-accent text-white">
            <Check className="h-3 w-3" strokeWidth={3.5} aria-hidden="true" />
          </span>
          <span className="text-pretty">{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function OfferScreen({ kind, copy, image, price, onAccept, onBack }: OfferScreenProps) {
  useLockScroll()
  const screen = copy[kind]
  const isVip = kind === "vip"

  return (
    <div
      className="home-page fixed inset-0 z-50 overflow-y-auto bg-home-bg text-home-ink"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offer-screen-title"
    >
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-5 px-4 pb-0 pt-4">
        <button
          type="button"
          onClick={onBack}
          className="flex w-fit items-center gap-2 rounded-full px-3 py-2 text-sm font-bold text-home-muted transition hover:text-home-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {copy.back}
        </button>

        <div className="relative overflow-hidden rounded-[28px] clay-panel">
          <img src={image} alt="" className="h-52 w-full object-cover object-center sm:h-60" />
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-home-accent-deep">{screen.eyebrow}</p>
          <h2 id="offer-screen-title" className="text-balance text-[26px] font-black leading-tight">
            {screen.title}
          </h2>
          <p className="text-pretty text-sm font-medium text-home-muted">{screen.body}</p>
        </div>

        {isVip && (
          <div className="rounded-[22px] border border-home-accent/40 bg-white/60 p-4">
            <p className="mb-3 flex items-center gap-2 text-sm font-black text-home-accent-deep">
              <Gift className="h-4 w-4" aria-hidden="true" />
              {copy.vip.bonusTitle}
            </p>
            <CheckList items={copy.vip.bonuses} />
          </div>
        )}

        <div className="rounded-[22px] bg-white/60 p-4">
          <p className="mb-3 text-sm font-black">{copy.includedTitle}</p>
          <CheckList items={copy.included} />
        </div>

        <div className="sticky bottom-0 -mx-4 mt-auto flex flex-col gap-3 bg-home-bg/95 px-4 pb-4 pt-3 backdrop-blur">
          <PriceBlock copy={copy} price={price} />
          <button type="button" onClick={onAccept} className="clay-orange w-full px-5 py-4 text-base font-extrabold">
            {screen.cta} · {price.now}
          </button>
        </div>
      </div>
    </div>
  )
}

type ExitPopupProps = {
  copy: OfferCopy
  video: string
  price: PriceView
  onAccept: () => void
  onClose: () => void
}

export function ExitPopup({ copy, video, price, onAccept, onClose }: ExitPopupProps) {
  useLockScroll()
  const screen = copy.exit

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2a1608]/65 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-popup-title"
    >
      <div className="relative max-h-full w-full max-w-[430px] overflow-y-auto rounded-[28px] clay-panel text-home-ink">
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.close}
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/75"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="relative h-60 overflow-hidden bg-[#170b25] sm:h-64">
          <video
            src={video}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-label={screen.previewLabel}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
          <span className="absolute left-3 top-3 rounded-full bg-black/60 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
            {screen.previewLabel}
          </span>
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 to-transparent" />
        </div>

        <div className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-home-accent-deep">{screen.eyebrow}</p>
            <h2 id="exit-popup-title" className="text-balance text-2xl font-black leading-tight">
              {screen.title}
            </h2>
            <p className="text-pretty text-sm font-medium text-home-muted">{screen.body}</p>
          </div>

          <PriceBlock copy={copy} price={price} />

          <button type="button" onClick={onAccept} className="clay-orange w-full px-5 py-3.5 text-sm font-extrabold">
            {screen.cta} · {price.now}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="mx-auto text-sm font-bold text-home-muted underline-offset-4 transition hover:text-home-ink hover:underline"
          >
            {screen.leave}
          </button>
        </div>
      </div>
    </div>
  )
}
