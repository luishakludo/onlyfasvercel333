"use client"

import { useEffect, useState } from "react"
import { Bell, BellRing, Check, Loader2, X } from "lucide-react"
import { deliveryCopy } from "@/lib/i18n/delivery-copy"
import { textDirection, type UiLocale } from "@/lib/i18n/ui-locale"

const STORAGE_KEY = "inpriv-notify-v1"
const SHOW_DELAY_MS = 1600

type Phase = "hidden" | "ask" | "busy" | "done" | "blocked" | "error"

function keyToBytes(base64Url: string) {
  const padded = base64Url.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(base64Url.length / 4) * 4, "=")
  const raw = atob(padded)
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

function isSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window
}

/** Aviso discreto, no estilo claymorphism, perguntando se a pessoa quer receber as novidades. */
export function NotificationPrompt({ locale }: { locale: UiLocale }) {
  const copy = deliveryCopy(locale)
  const [phase, setPhase] = useState<Phase>("hidden")

  useEffect(() => {
    if (!isSupported() || Notification.permission !== "default") return
    if (window.localStorage.getItem(STORAGE_KEY)) return
    const timer = window.setTimeout(() => setPhase("ask"), SHOW_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [])

  function dismiss() {
    window.localStorage.setItem(STORAGE_KEY, "dismissed")
    setPhase("hidden")
  }

  async function enable() {
    setPhase("busy")
    try {
      const permission = await Notification.requestPermission()
      if (permission !== "granted") {
        window.localStorage.setItem(STORAGE_KEY, "blocked")
        return setPhase(permission === "denied" ? "blocked" : "hidden")
      }

      const keyResponse = await fetch("/api/push/subscribe", { cache: "no-store" })
      if (!keyResponse.ok) throw new Error("key")
      const { publicKey } = (await keyResponse.json()) as { publicKey: string }

      await navigator.serviceWorker.register("/sw.js", { scope: "/" })
      const registration = await navigator.serviceWorker.ready
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(publicKey) }))

      const saved = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: subscription.toJSON(), locale }),
      })
      if (!saved.ok) throw new Error("save")

      window.localStorage.setItem(STORAGE_KEY, "enabled")
      setPhase("done")
      window.setTimeout(() => setPhase("hidden"), 2600)
    } catch {
      setPhase("error")
    }
  }

  if (phase === "hidden") return null

  const message =
    phase === "done" ? copy.nDone : phase === "blocked" ? copy.nBlocked : phase === "error" ? copy.nFail : copy.nBody
  const closable = phase !== "busy"

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      dir={textDirection(locale)}
    >
      <section
        role="dialog"
        aria-live="polite"
        aria-labelledby="notify-title"
        className="clay-panel pointer-events-auto relative flex w-full max-w-sm flex-col gap-4 p-5 shadow-[0_28px_60px_-18px_rgb(60_30_10/0.45),0_10px_22px_-10px_rgb(60_30_10/0.3)] animate-in fade-in slide-in-from-bottom-6 duration-500"
      >
        {closable && (
          <button
            type="button"
            onClick={dismiss}
            aria-label={copy.nLater}
            className="absolute end-3 top-3 grid size-8 place-items-center rounded-full text-home-muted"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}

        <div className="flex items-start gap-3 pe-6">
          <span className="clay-orange grid size-12 shrink-0 place-items-center rounded-2xl" aria-hidden="true">
            {phase === "done" ? <Check className="size-6" /> : phase === "ask" || phase === "busy" ? <BellRing className="size-6" /> : <Bell className="size-6" />}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id="notify-title" className="font-display text-lg leading-tight font-extrabold text-balance text-home-ink">
              {copy.nTitle}
            </h2>
            <p className="text-sm leading-relaxed text-pretty text-home-muted">{message}</p>
          </div>
        </div>

        {(phase === "ask" || phase === "busy" || phase === "error") && (
          <>
            {phase !== "error" && (
              <p className="clay-well px-4 py-3 text-[13px] leading-relaxed text-pretty text-home-ink">{copy.nNote}</p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={dismiss}
                disabled={phase === "busy"}
                className="clay-key flex h-11 flex-1 items-center justify-center text-sm font-semibold disabled:opacity-60"
              >
                {copy.nLater}
              </button>
              <button
                type="button"
                onClick={enable}
                disabled={phase === "busy"}
                className="clay-orange flex h-11 flex-[1.4] items-center justify-center gap-2 text-sm font-bold disabled:opacity-80"
              >
                {phase === "busy" && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                {phase === "busy" ? copy.nBusy : copy.nEnable}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
