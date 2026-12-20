import { NextResponse } from "next/server"
import { capturePaypalOrder, getPaypalOrder, PAYPAL_ORDER_ID, paypalConfigured } from "@/lib/paypal/server"

export const dynamic = "force-dynamic"

const PRODUCT = /^[a-z0-9-]{2,60}$/

// O PayPal devolve o comprador aqui depois da aprovação (?token=<pedido>). A captura acontece no servidor
// e só então a pessoa vai para a entrega, que confirma o pagamento de novo antes de liberar o acesso.
export async function GET(request: Request) {
  const url = new URL(request.url)
  const product = url.searchParams.get("product") ?? ""
  const orderId = url.searchParams.get("token") ?? ""

  if (!PRODUCT.test(product) || !PAYPAL_ORDER_ID.test(orderId) || !paypalConfigured()) {
    return NextResponse.redirect(new URL("/", url.origin))
  }

  try {
    const order = await getPaypalOrder(orderId)
    const expected = order?.purchase_units?.[0]?.custom_id?.split("|")[1]
    if (order && expected === product && order.status === "APPROVED") {
      await capturePaypalOrder(orderId)
    }
  } catch (error) {
    console.error("[paypal-return] falha", error instanceof Error ? error.message : "unknown")
  }

  return NextResponse.redirect(new URL(`/entrega?product=${encodeURIComponent(product)}&paypal_order=${orderId}`, url.origin))
}
