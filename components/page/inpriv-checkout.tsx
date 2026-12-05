"use client"

import { useEffect, useMemo, useState } from "react"
import { loadStripe, type Appearance, type Stripe, type StripeElementLocale } from "@stripe/stripe-js"
import { Elements, ExpressCheckoutElement, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js"
import { Lock, X } from "lucide-react"
import { STRIPE_CURRENCIES, currencyLabel, formatMinor } from "@/lib/pricing/currencies"

export type CheckoutLabels = {
  emailLabel: string
  emailPlaceholder: string
  emailHelp: string
  enterEmail: string
  loading: string
  processing: string
  pay: string
  securedBy: string
  checkDetails: string
  paymentFailed: string
  networkError: string
  somethingWrong: string
  close: string
}

export type CheckoutOffer = {
  id: string
  title: string
  description: string
  image?: string
  accent: string
}

type CheckoutProps = {
  offer: CheckoutOffer
  slug: string
  publishableKey: string
  currency: string
  minor: number
  oldMinor?: number
  loadingPrice: boolean
  uiLocale: string
  labels: CheckoutLabels
  onCurrencyChange: (currency: string) => void
  onClose: () => void
}

const stripeCache = new Map<string, Promise<Stripe | null>>()

function getStripePromise(key: string) {
  let promise = stripeCache.get(key)
  if (!promise) {
    promise = loadStripe(key)
    stripeCache.set(key, promise)
  }
  return promise
}

const STRIPE_LOCALES: Record<string, StripeElementLocale> = { en: "en", es: "es", pt: "pt-BR", zh: "zh", hi: "auto" }

const appearance: Appearance = {
  theme: "stripe",
  variables: {
    colorPrimary: "#f26a1b",
    colorBackground: "#fffaf3",
    colorText: "#1f1b16",
    colorTextSecondary: "#70685d",
    colorDanger: "#b3261e",
    fontFamily: "DM Sans, system-ui, sans-serif",
    borderRadius: "16px",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": { border: "1px solid #f0dcc6", boxShadow: "inset 2px 3px 6px rgba(190,130,70,0.14)" },
    ".Input:focus": { border: "1px solid #f26a1b", boxShadow: "0 0 0 3px rgba(242,106,27,0.2)" },
    ".Tab, .AccordionItem": { border: "1px solid #f0dcc6", boxShadow: "none" },
    ".Tab--selected, .AccordionItem--selected": { border: "1px solid #f26a1b", boxShadow: "0 0 0 2px rgba(242,106,27,0.18)" },
  },
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function InPrivCheckout(props: CheckoutProps) {
  const { publishableKey, currency, minor, uiLocale, labels, onClose } = props
  const stripePromise = useMemo(() => getStripePromise(publishableKey), [publishableKey])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose()
    document.addEventListener("keydown", onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2a1608]/55 backdrop-blur-sm sm:items-center sm:px-4 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
    >
      <div className="clay-panel relative flex max-h-[94dvh] w-full max-w-[460px] flex-col overflow-hidden !rounded-b-none text-home-ink sm:!rounded-b-[2rem]">
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <span className="font-display text-xl font-extrabold tracking-tight">
            In <span className="text-home-accent">Priv</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={labels.close}
            className="clay-key flex h-9 w-9 items-center justify-center !rounded-full text-home-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto px-5 pb-6 pt-2">
          <Summary {...props} />

          {STRIPE_KEY_OK(publishableKey) ? (
            <Elements
              stripe={stripePromise}
              options={{
                mode: "payment",
                amount: Math.max(minor, 1),
                currency: currency.toLowerCase(),
                appearance,
                locale: STRIPE_LOCALES[uiLocale] ?? "auto",
                fonts: [{ cssSrc: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&display=swap" }],
              }}
            >
              <CheckoutForm {...props} />
            </Elements>
          ) : (
            <p role="alert" className="clay-well px-4 py-3 text-sm font-semibold text-home-accent-deep">
              {labels.somethingWrong}
            </p>
          )}

          <p className="inline-flex items-center justify-center gap-1.5 text-[13px] font-semibold text-home-muted">
            <Lock className="h-3.5 w-3.5 text-home-accent" aria-hidden="true" />
            {labels.securedBy}
          </p>
        </div>
      </div>
    </div>
  )
}

const STRIPE_KEY_OK = (key: string) => key.startsWith("pk_")

function Summary({ offer, currency, minor, oldMinor, loadingPrice, uiLocale, onCurrencyChange }: CheckoutProps) {
  const numberLocale = typeof navigator === "undefined" ? undefined : navigator.language
  return (
    <div className="clay-well flex items-center gap-3 p-3">
      {offer.image ? (
        <img src={offer.image} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
      ) : null}
      <div className="min-w-0 flex-1">
        <h2 id="checkout-title" className="font-display text-[15px] font-bold leading-snug">
          {offer.title}
        </h2>
        <p className="mt-0.5 text-[13px] font-medium leading-snug text-home-muted">{offer.description}</p>
      </div>
      <div className="shrink-0 text-right">
        {oldMinor ? <p className="text-xs font-semibold text-home-muted line-through">{formatMinor(oldMinor, currency, numberLocale)}</p> : null}
        <p className={`text-lg font-extrabold text-home-accent-deep transition-opacity ${loadingPrice ? "opacity-50" : ""}`}>
          {formatMinor(minor, currency, numberLocale)}
        </p>
        <select
          aria-label="Currency"
          value={currency}
          onChange={(event) => onCurrencyChange(event.target.value)}
          className="mt-1 max-w-[120px] cursor-pointer rounded-lg bg-transparent text-xs font-bold text-home-muted outline-none focus-visible:ring-2 focus-visible:ring-home-accent"
        >
          {STRIPE_CURRENCIES.map((code) => (
            <option key={code} value={code}>
              {currencyLabel(code, uiLocale)}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

function CheckoutForm({ offer, slug, currency, minor, loadingPrice, labels, uiLocale }: CheckoutProps) {
  const stripe = useStripe()
  const elements = useElements()
  const [email, setEmail] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [showExpress, setShowExpress] = useState(false)
  const numberLocale = typeof navigator === "undefined" ? undefined : navigator.language
  const emailValid = EMAIL_RE.test(email)

  async function pay(source: "card" | "wallet", walletEmail?: string) {
    if (!stripe || !elements || busy) return
    const payerEmail = walletEmail || email
    if (!EMAIL_RE.test(payerEmail)) {
      setError(labels.enterEmail)
      return
    }
    setBusy(true)
    setError("")

    try {
      const submitted = await elements.submit()
      if (submitted.error) {
        setError(submitted.error.message || labels.checkDetails)
        return
      }

      const response = await fetch("/api/checkout/intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId: offer.id,
          currency,
          deliveryProduct: slug,
          email: payerEmail,
          requestId: crypto.randomUUID(),
        }),
      })
      const intent = (await response.json().catch(() => ({}))) as { clientSecret?: string; error?: string }
      if (!response.ok || !intent.clientSecret) {
        setError(intent.error || labels.somethingWrong)
        return
      }

      const result = await stripe.confirmPayment({
        elements,
        clientSecret: intent.clientSecret,
        confirmParams: {
          return_url: `${window.location.origin}/entrega?product=${encodeURIComponent(slug)}`,
          ...(source === "card" ? { payment_method_data: { billing_details: { email: payerEmail } } } : {}),
        },
        redirect: "if_required",
      })

      if (result.error) {
        const friendly = result.error.type === "card_error" || result.error.type === "validation_error"
        setError(friendly ? result.error.message || labels.paymentFailed : labels.paymentFailed)
        return
      }

      window.location.assign(`/entrega?product=${encodeURIComponent(slug)}&payment_intent=${result.paymentIntent.id}`)
    } catch {
      setError(labels.networkError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void pay("card")
      }}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="checkout-email" className="text-[13px] font-bold">
          {labels.emailLabel}
        </label>
        <input
          id="checkout-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={labels.emailPlaceholder}
          className="h-12 w-full rounded-2xl border border-[#f0dcc6] bg-[#fffaf3] px-4 text-[15px] font-medium shadow-[inset_2px_3px_6px_rgba(190,130,70,0.14)] outline-none transition focus:border-home-accent focus:ring-[3px] focus:ring-home-accent/20"
        />
        <p className="text-xs font-medium text-home-muted">{labels.emailHelp}</p>
      </div>

      <div className={showExpress ? "flex flex-col gap-3" : "hidden"}>
        <ExpressCheckoutElement
          options={{ buttonHeight: 48, emailRequired: true, buttonTheme: { applePay: "black", googlePay: "black" } }}
          onReady={({ availablePaymentMethods }) => setShowExpress(Boolean(availablePaymentMethods))}
          onConfirm={(event) => void pay("wallet", event.billingDetails?.email)}
        />
        <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-home-muted" aria-hidden="true">
          <span className="h-px flex-1 bg-[#f0dcc6]" />
          <span>·</span>
          <span className="h-px flex-1 bg-[#f0dcc6]" />
        </div>
      </div>

      <PaymentElement
        options={{
          layout: { type: "accordion", defaultCollapsed: false, radios: "never", spacedAccordionItems: true },
          fields: { billingDetails: { email: "never" } },
        }}
      />

      {error ? (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-800">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={!stripe || !elements || busy || loadingPrice || !emailValid}
        className="clay-orange w-full px-5 py-4 text-[15px] font-extrabold disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? labels.processing : `${labels.pay} · ${formatMinor(minor, currency, numberLocale)}`}
      </button>
      <span className="sr-only" aria-live="polite">
        {uiLocale}
      </span>
    </form>
  )
}
