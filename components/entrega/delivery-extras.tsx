"use client"

import { useEffect, useRef, useState } from "react"
import useSWR from "swr"
import { Check } from "lucide-react"
import { useAccount } from "@/lib/home/session"
import { deliveryCopy } from "@/lib/i18n/delivery-copy"
import { INTL_LOCALE, type UiLocale } from "@/lib/i18n/ui-locale"
import { formatMinor, toMinor } from "@/lib/pricing/currencies"

type Offer = {
  id: string
  title: string
  description: string
  image: string
  buttonLabel: string
  currency: "USD" | "BRL"
  price: number
  oldPrice: number
  modelName: string
}

function money(value: number, currency: "USD" | "BRL", locale: UiLocale) {
  return formatMinor(toMinor(value, currency), currency, INTL_LOCALE[locale])
}

/** Depois do pagamento: vincula a compra à conta e mostra as ofertas extras. A confirmação do pagamento é sempre refeita no servidor. */
export function DeliveryExtras({ refId, locale }: { refId: string; locale: UiLocale }) {
  const copy = deliveryCopy(locale)
  const { account, token } = useAccount()
  const [claim, setClaim] = useState<"idle" | "saving" | "done" | "error">("idle")
  const [claimError, setClaimError] = useState("")
  const [buying, setBuying] = useState<string | null>(null)
  const [error, setError] = useState("")
  const requestId = useRef("")
  const tried = useRef(false)

  const { data } = useSWR<{ offers: Offer[] }>(`/api/members/upsell?ref=${encodeURIComponent(refId)}`, (url: string) => {
    return fetch(url, { cache: "no-store", headers: token ? { Authorization: `Bearer ${token}` } : {} }).then((response) => (response.ok ? response.json() : { offers: [] }))
  }, { revalidateOnFocus: false })

  useEffect(() => {
    if (!token || tried.current) return
    tried.current = true
    setClaim("saving")
    fetch("/api/members/claim", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ ref: refId }) })
      .then(async (response) => {
        if (response.ok) return setClaim("done")
        const body = (await response.json().catch(() => ({}))) as { error?: string }
        setClaimError(response.status === 402 || response.status === 409 ? (body.error ?? copy.claimError) : copy.claimError)
        setClaim("error")
      })
      .catch(() => {
        setClaimError(copy.offline)
        setClaim("error")
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, refId])

  async function buy(offerId: string) {
    setError("")
    setBuying(offerId)
    requestId.current ||= crypto.randomUUID().replace(/-/g, "")
    try {
      const response = await fetch("/api/stripe/create-upsell-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ ref: refId, offerId, requestId: `${requestId.current}${offerId}`.slice(0, 100).padEnd(16, "0") }),
      })
      const body = (await response.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!response.ok || !body.url) throw new Error(body.error ?? copy.checkoutError)
      window.location.assign(body.url)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : copy.checkoutError)
      setBuying(null)
    }
  }

  // As ofertas extras cobram com o cartão salvo na Stripe, então não valem para compras feitas no PayPal.
  const offers = /^(cs|pi)_/.test(refId) ? (data?.offers ?? []) : []
  return (
    <div className="mt-6 flex flex-col gap-4 text-left">
      {account && claim === "done" && (
        <p className="clay-well flex items-center gap-2 px-4 py-3 text-sm font-semibold text-home-ink">
          <Check className="size-4 shrink-0 text-home-accent" aria-hidden="true" />
          {copy.saved(account.username)}
        </p>
      )}
      {account && claim === "error" && <p role="alert" className="text-sm text-home-muted">{claimError}</p>}
      {!account && (
        <p className="text-center text-xs leading-relaxed text-home-muted">
          {copy.hintPre}{" "}
          <a href="/home" className="font-bold text-home-accent-deep underline">{copy.memberArea}</a> {copy.hintPost}
        </p>
      )}

      {offers.map((offer) => (
        <div key={offer.id} className="clay-panel flex flex-col gap-3 p-4">
          <div className="flex items-center gap-3">
            {offer.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={offer.image} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold tracking-[0.14em] text-home-accent-deep uppercase">{copy.exclusive}</p>
              <h2 className="font-display text-lg leading-tight font-extrabold">{offer.title}</h2>
            </div>
          </div>
          {offer.description && <p className="text-sm leading-relaxed text-home-muted">{offer.description}</p>}
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-extrabold">{money(offer.price, offer.currency, locale)}</span>
            {offer.oldPrice > 0 && <span className="text-sm text-home-muted line-through">{money(offer.oldPrice, offer.currency, locale)}</span>}
          </div>
          <button type="button" onClick={() => buy(offer.id)} disabled={buying !== null} className="clay-orange home-pill min-h-12 px-5 text-base font-bold disabled:opacity-70">
            {buying === offer.id ? copy.opening : offer.buttonLabel}
          </button>
        </div>
      ))}
      {error && <p role="alert" className="text-center text-sm font-semibold text-home-accent-deep">{error}</p>}
    </div>
  )
}
