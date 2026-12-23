"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Clock, Heart, Loader2, ShieldCheck, Video } from "lucide-react"
import { MEETING_INTL_LOCALE, MEETING_UPSELL, meetingCopy, meetingStorageKey } from "@/lib/members/meeting"
import { formatMinor } from "@/lib/pricing/currencies"
import { textDirection, type UiLocale } from "@/lib/i18n/ui-locale"

type Props = {
  refId: string
  creatorName: string
  creatorImage?: string
  /** Idioma, moeda e valor já calculados no servidor para esta pessoa. */
  locale: UiLocale
  currency: string
  minor: number
  /** Prévia do design: não cria pagamento e não grava nada no navegador. */
  preview?: boolean
}

function newRequestId() {
  return crypto.randomUUID().replace(/-/g, "")
}

/** Oferta única do encontro virtual, mostrada logo depois da compra. Só fecha pelos botões, nunca por clique fora. */
export function MeetingUpsell({ refId, creatorName, creatorImage, locale, currency, minor, preview = false }: Props) {
  const copy = meetingCopy(locale)
  const price = formatMinor(minor, currency, MEETING_INTL_LOCALE[locale])
  const [open, setOpen] = useState(preview)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [previewAccepted, setPreviewAccepted] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const requestId = useRef("")

  useEffect(() => {
    if (preview) return
    try {
      if (!window.localStorage.getItem(meetingStorageKey(refId))) setOpen(true)
    } catch {
      setOpen(true)
    }
  }, [preview, refId])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    dialogRef.current?.focus()
    return () => {
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [open])

  function trapFocus(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return
    const items = dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])")
    if (!items?.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  function decline() {
    if (!preview) {
      try {
        window.localStorage.setItem(meetingStorageKey(refId), "declined")
      } catch {
        // Sem armazenamento, a oferta apenas pode reaparecer ao recarregar.
      }
    }
    setOpen(false)
  }

  async function accept() {
    if (pending) return
    setError("")
    if (preview) return setPreviewAccepted(true)
    setPending(true)
    requestId.current ||= newRequestId()
    try {
      const response = await fetch("/api/stripe/create-meeting-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: refId, requestId: requestId.current }),
      })
      const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!response.ok || !data.url) throw new Error("checkout")
      window.location.assign(data.url)
    } catch {
      setPending(false)
      requestId.current = ""
      setError(copy.error)
    }
  }

  if (!open) {
    return preview ? (
      <button type="button" onClick={() => setOpen(true)} className="rounded-full bg-meet-leaf px-6 py-3 text-sm font-bold text-meet-paper">
        {copy.reopen}
      </button>
    ) : null
  }

  return (
    <div className="meet-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-meet-ink/60 p-3 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="meeting-title"
        aria-describedby="meeting-body"
        tabIndex={-1}
        onKeyDown={trapFocus}
        className="meet-card-in flex max-h-[94dvh] w-full max-w-sm flex-col overflow-y-auto rounded-[2rem] bg-meet-paper font-panel text-meet-ink shadow-2xl shadow-meet-ink/30 outline-none"
      >
        <div className="relative mx-3 mt-3 aspect-[4/3] shrink-0 overflow-hidden rounded-[1.5rem] bg-meet-sage sm:aspect-[5/4]">
          {creatorImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={creatorImage} alt={copy.photoAlt(creatorName)} className="size-full object-cover object-top" />
          ) : (
            <div className="grid size-full place-items-center text-meet-leaf" aria-hidden="true">
              <Video className="size-12" />
            </div>
          )}
          <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-meet-paper/95 px-3 py-1.5 text-xs font-bold text-meet-leaf">
            <Check className="size-3.5" aria-hidden="true" />
            {copy.eyebrow}
          </span>
          <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-meet-rose px-3 py-1.5 text-xs font-bold text-meet-paper">
            <Clock className="size-3.5" aria-hidden="true" />
            {MEETING_UPSELL.durationMinutes} {copy.minutes}
          </span>
        </div>

        <div className="flex flex-col gap-4 px-6 pt-5 pb-6">
          <div className="flex flex-col gap-2 text-center">
            <h2 id="meeting-title" className="font-display flex items-center justify-center gap-2 text-2xl leading-tight font-extrabold text-balance">
              {copy.title}
              <Heart className="size-5 shrink-0 fill-meet-rose text-meet-rose" aria-hidden="true" />
            </h2>
            <p id="meeting-body" className="text-[15px] leading-relaxed text-pretty text-meet-ink/75">
              {copy.body}
            </p>
          </div>

          <ul className="flex flex-col gap-2 rounded-2xl bg-meet-sage px-4 py-3.5">
            {copy.highlights.map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-sm font-semibold">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-meet-leaf text-meet-paper" aria-hidden="true">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>

          <p className="flex items-baseline justify-center gap-1.5 text-meet-ink">
            <span className="font-display text-4xl font-extrabold">{price}</span>
            <span className="text-sm text-meet-ink/60">{copy.oneTime}</span>
          </p>

          {error && (
            <p role="alert" className="rounded-xl bg-meet-rose/15 px-4 py-2.5 text-center text-sm font-semibold text-meet-ink">
              {error}
            </p>
          )}
          {previewAccepted && (
            <p role="status" className="rounded-xl bg-meet-sage px-4 py-2.5 text-center text-sm font-semibold text-meet-leaf">
              {copy.previewNotice}
            </p>
          )}

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={accept}
              disabled={pending}
              className="flex h-13 items-center justify-center gap-2 rounded-full bg-meet-leaf px-6 text-base font-bold text-meet-paper transition active:scale-[0.98] disabled:opacity-70"
            >
              {pending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Video className="size-5" aria-hidden="true" />}
              {copy.accept}
            </button>
            <button
              type="button"
              onClick={decline}
              disabled={pending}
              className="h-11 rounded-full text-sm font-semibold text-meet-ink/65 transition hover:text-meet-ink disabled:opacity-50"
            >
              {copy.decline}
            </button>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-xs text-meet-ink/55">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            {copy.safe}
          </p>
        </div>
      </div>
    </div>
  )
}
