"use client"

import { useEffect, useRef, useState } from "react"
import useSWR from "swr"
import { Check } from "lucide-react"
import { useAccount } from "@/lib/home/session"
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

const fetcher = (url: string) => fetch(url, { cache: "no-store" }).then((response) => (response.ok ? response.json() : { offers: [] }))

function money(value: number, currency: "USD" | "BRL") {
  return formatMinor(toMinor(value, currency), currency)
}

/** Depois do pagamento: vincula a compra à conta e mostra as ofertas extras. A confirmação do pagamento é sempre refeita no servidor. */
export function DeliveryExtras({ refId }: { refId: string }) {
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
        setClaimError(body.error ?? "Não foi possível vincular a compra.")
        setClaim("error")
      })
      .catch(() => {
        setClaimError("Sem conexão. Tente novamente.")
        setClaim("error")
      })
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
      if (!response.ok || !body.url) throw new Error(body.error ?? "Não foi possível abrir o pagamento.")
      window.location.assign(body.url)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível abrir o pagamento.")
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
          Compra salva na conta @{account.username}. Ela aparece na aba Assinaturas.
        </p>
      )}
      {account && claim === "error" && <p role="alert" className="text-sm text-home-muted">{claimError}</p>}
      {!account && (
        <p className="text-center text-xs leading-relaxed text-home-muted">
          Para guardar este acesso na sua conta, entre na{" "}
          <a href="/home" className="font-bold text-home-accent-deep underline">área de membros</a> e abra esta página de novo.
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
              <p className="text-xs font-bold tracking-[0.14em] text-home-accent-deep uppercase">Oferta exclusiva</p>
              <h2 className="font-display text-lg leading-tight font-extrabold">{offer.title}</h2>
            </div>
          </div>
          {offer.description && <p className="text-sm leading-relaxed text-home-muted">{offer.description}</p>}
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-extrabold">{money(offer.price, offer.currency)}</span>
            {offer.oldPrice > 0 && <span className="text-sm text-home-muted line-through">{money(offer.oldPrice, offer.currency)}</span>}
          </div>
          <button type="button" onClick={() => buy(offer.id)} disabled={buying !== null} className="clay-orange home-pill min-h-12 px-5 text-base font-bold disabled:opacity-70">
            {buying === offer.id ? "Abrindo pagamento…" : offer.buttonLabel}
          </button>
        </div>
      ))}
      {error && <p role="alert" className="text-center text-sm font-semibold text-home-accent-deep">{error}</p>}
    </div>
  )
}
