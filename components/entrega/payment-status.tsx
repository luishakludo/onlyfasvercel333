"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Check, LoaderCircle, RefreshCw } from "lucide-react"
import { deliveryCopy } from "@/lib/i18n/delivery-copy"
import { textDirection, type UiLocale } from "@/lib/i18n/ui-locale"

export type PaymentStatusMode = "waiting" | "failed" | "missing"

const POLL_INTERVAL_MS = 4000
const MAX_POLLS = 45

export function PaymentStatus({ mode, locale }: { mode: PaymentStatusMode; locale: UiLocale }) {
  const router = useRouter()
  const [refreshing, setRefreshing] = useState(false)
  const [gaveUp, setGaveUp] = useState(false)
  const all = deliveryCopy(locale)
  const copy = all[mode]

  useEffect(() => {
    if (mode !== "waiting") return
    let polls = 0
    const timer = window.setInterval(() => {
      polls += 1
      router.refresh()
      if (polls >= MAX_POLLS) {
        window.clearInterval(timer)
        setGaveUp(true)
      }
    }, POLL_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [mode, router])

  const refreshNow = () => {
    setRefreshing(true)
    setGaveUp(false)
    router.refresh()
    window.setTimeout(() => setRefreshing(false), 1200)
  }

  return (
    <main className="flex min-h-dvh flex-col items-center px-4 pt-6 pb-10" dir={textDirection(locale)} lang={locale}>
      <p className="font-display text-2xl font-extrabold tracking-tight">
        In <span className="text-home-accent">Priv</span>
      </p>

      <section
        className="clay-panel home-pop mt-6 w-full max-w-md overflow-hidden rounded-[2rem]"
        aria-live="polite"
      >
        <div className="relative aspect-[16/9] w-full bg-[#f6dcc3]">
          <Image
            src="/images/home/pending-payment.png"
            alt=""
            fill
            priority
            sizes="(min-width: 448px) 448px, 100vw"
            className="object-cover"
          />
        </div>

        <div className="flex flex-col items-center px-6 pt-6 pb-7 text-center">
          <p className="text-xs font-bold tracking-[0.18em] text-home-accent-deep uppercase">{copy.eyebrow}</p>
          <h1 className="font-display mt-2 text-balance text-3xl leading-tight font-extrabold">{copy.title}</h1>
          <p className="mt-3 text-pretty text-base leading-relaxed text-home-muted">{copy.text}</p>

          {mode === "waiting" && (
            <ol className="clay-well mt-6 flex w-full flex-col gap-3 p-4 text-left text-sm font-semibold">
              <Step state="done" label={all.stepSent} />
              <Step state={gaveUp ? "idle" : "active"} label={all.stepConfirming} />
              <Step state="idle" label={all.stepReleased} />
            </ol>
          )}

          {mode === "waiting" && gaveUp && (
            <p className="mt-4 text-sm text-home-muted">
              {all.slow}
            </p>
          )}

          {mode === "waiting" && (
            <button
              type="button"
              onClick={refreshNow}
              disabled={refreshing}
              className="clay-orange home-pill mt-6 flex min-h-12 w-full items-center justify-center gap-2 px-6 text-base font-bold disabled:opacity-70"
            >
              <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
              {all.refresh}
            </button>
          )}

          {mode === "failed" && (
            <button
              type="button"
              onClick={() => window.history.back()}
              className="clay-orange home-pill mt-6 flex min-h-12 w-full items-center justify-center px-6 text-base font-bold"
            >
              {all.retry}
            </button>
          )}
        </div>
      </section>

      <p className="mt-6 max-w-xs text-center text-xs leading-relaxed text-home-muted">
        {all.secure}
      </p>
    </main>
  )
}

function Step({ state, label }: { state: "done" | "active" | "idle"; label: string }) {
  return (
    <li className="flex items-center gap-3">
      <span
        className={
          state === "done"
            ? "flex size-6 items-center justify-center rounded-full bg-home-accent text-white"
            : state === "active"
              ? "flex size-6 items-center justify-center rounded-full bg-[#fde3cc] text-home-accent-deep"
              : "flex size-6 items-center justify-center rounded-full border border-[#e8be96]/60 bg-white/60"
        }
        aria-hidden="true"
      >
        {state === "done" && <Check className="size-3.5" strokeWidth={3} />}
        {state === "active" && <LoaderCircle className="size-3.5 animate-spin" />}
      </span>
      <span className={state === "idle" ? "text-home-muted" : "text-home-ink"}>{label}</span>
    </li>
  )
}
