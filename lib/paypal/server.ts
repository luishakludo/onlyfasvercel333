import "server-only"
import { fromMinor, isWholeCurrency } from "@/lib/pricing/currencies"

const LIVE_BASE = "https://api-m.paypal.com"
const SANDBOX_BASE = "https://api-m.sandbox.paypal.com"

// Moedas que o PayPal aceita para cobrança internacional. Qualquer outra (CLP, INR, CNY...) cobra em dólar.
export const PAYPAL_CURRENCIES = new Set([
  "AUD", "BRL", "CAD", "CHF", "CZK", "DKK", "EUR", "GBP", "HKD", "HUF", "ILS", "JPY",
  "MXN", "MYR", "NOK", "NZD", "PHP", "PLN", "SEK", "SGD", "THB", "TWD", "USD",
])

export const PAYPAL_ORDER_ID = /^[A-Z0-9]{10,40}$/

export function paypalConfigured() {
  return Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET)
}

type Session = { base: string; token: string; expiresAt: number }
let session: Session | null = null

async function requestToken(base: string): Promise<Session | null> {
  const auth = Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString("base64")
  const response = await fetch(`${base}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
    cache: "no-store",
  })
  if (!response.ok) return null
  const data = (await response.json()) as { access_token?: string; expires_in?: number }
  if (!data.access_token) return null
  return { base, token: data.access_token, expiresAt: Date.now() + Math.max((data.expires_in ?? 300) - 60, 30) * 1000 }
}

// Tenta o ambiente de produção e, se as credenciais forem de teste, cai para o sandbox.
async function getSession(): Promise<Session> {
  if (!paypalConfigured()) throw new Error("PAYPAL_CLIENT_ID/PAYPAL_CLIENT_SECRET não configurados.")
  if (session && session.expiresAt > Date.now()) return session
  const bases = session ? [session.base] : [LIVE_BASE, SANDBOX_BASE]
  for (const base of bases) {
    const next = await requestToken(base)
    if (next) {
      if (!session) console.log("[paypal] ambiente:", base === LIVE_BASE ? "produção" : "sandbox")
      session = next
      return next
    }
  }
  throw new Error("Credenciais do PayPal recusadas.")
}

async function paypalFetch<T>(path: string, init: { method?: string; body?: unknown; requestId?: string } = {}) {
  const { base, token } = await getSession()
  const response = await fetch(`${base}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.requestId ? { "PayPal-Request-Id": init.requestId } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  })
  const data = (await response.json().catch(() => ({}))) as T & { name?: string; details?: { issue?: string }[] }
  return { ok: response.ok, status: response.status, data }
}

type PaypalOrder = {
  id: string
  status: string
  create_time?: string
  payer?: { email_address?: string }
  links?: { rel: string; href: string }[]
  purchase_units?: {
    custom_id?: string
    payments?: { captures?: { id: string; status: string; create_time?: string; amount?: { value: string; currency_code: string } }[] }
  }[]
}

export function paypalAmountValue(minor: number, currency: string) {
  return fromMinor(minor, currency).toFixed(isWholeCurrency(currency) ? 0 : 2)
}

export async function createPaypalOrder(input: {
  minor: number
  currency: string
  customId: string
  returnUrl: string
  cancelUrl: string
  requestId: string
  locale?: string
}) {
  const result = await paypalFetch<PaypalOrder>("/v2/checkout/orders", {
    method: "POST",
    requestId: input.requestId,
    body: {
      intent: "CAPTURE",
      purchase_units: [
        {
          custom_id: input.customId,
          description: "Acesso a conteúdo digital",
          amount: { currency_code: input.currency, value: paypalAmountValue(input.minor, input.currency) },
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            return_url: input.returnUrl,
            cancel_url: input.cancelUrl,
            user_action: "PAY_NOW",
            shipping_preference: "NO_SHIPPING",
            landing_page: "LOGIN",
            ...(input.locale ? { locale: input.locale } : {}),
          },
        },
      },
    },
  })
  if (!result.ok) {
    console.error("[paypal] create order falhou", result.status, result.data.name, result.data.details?.[0]?.issue)
    return null
  }
  const link = result.data.links?.find((item) => item.rel === "payer-action" || item.rel === "approve")
  return link ? { id: result.data.id, approveUrl: link.href } : null
}

export async function getPaypalOrder(orderId: string) {
  const result = await paypalFetch<PaypalOrder>(`/v2/checkout/orders/${encodeURIComponent(orderId)}`)
  return result.ok ? result.data : null
}

/** Captura o pedido aprovado pelo comprador. É idempotente: se já foi capturado, só devolve o pedido. */
export async function capturePaypalOrder(orderId: string) {
  const result = await paypalFetch<PaypalOrder>(`/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: "POST",
    requestId: `capture-${orderId}`,
    body: {},
  })
  if (result.ok) return result.data
  if (result.status === 422 && result.data.details?.some((detail) => detail.issue === "ORDER_ALREADY_CAPTURED")) {
    return getPaypalOrder(orderId)
  }
  console.error("[paypal] captura falhou", result.status, result.data.name, result.data.details?.[0]?.issue)
  return null
}

export type PaypalSale = {
  id: string
  offerId: string
  deliveryProduct: string
  country: string
  amountUsd: number
  amount: number
  currency: string
  createdAt: string
  email?: string
  ref?: string
}

/** Pedido só conta como pago se o PayPal confirma a captura. Os dados da oferta vêm do custom_id gravado pelo servidor. */
export async function paypalPaidOrder(orderId: string): Promise<PaypalSale | null> {
  if (!PAYPAL_ORDER_ID.test(orderId) || !paypalConfigured()) return null
  try {
    const order = await getPaypalOrder(orderId)
    if (!order || order.status !== "COMPLETED") return null
    const unit = order.purchase_units?.[0]
    const capture = unit?.payments?.captures?.find((item) => item.status === "COMPLETED")
    const [offerId, deliveryProduct, country = "", amountUsd = "", ref = ""] = (unit?.custom_id ?? "").split("|")
    if (!capture?.amount || !offerId || !deliveryProduct) return null
    return {
      id: order.id,
      offerId,
      deliveryProduct,
      country,
      amountUsd: Number(amountUsd) || 0,
      amount: Number(capture.amount.value),
      currency: capture.amount.currency_code.toUpperCase(),
      createdAt: capture.create_time ?? order.create_time ?? new Date().toISOString(),
      email: order.payer?.email_address,
      ref: ref || undefined,
    }
  } catch (error) {
    console.error("[paypal] verificação falhou", error instanceof Error ? error.message : "unknown")
    return null
  }
}
