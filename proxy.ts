import { NextResponse, type NextRequest } from "next/server"
import { decideTraffic } from "@/lib/traffic/evaluate"
import { getTrafficConfig } from "@/lib/traffic/store"

// Fluxos de pagamento, webhooks e testes nunca passam pelo filtro de tráfego.
const SKIPPED = new Set(["api", "admin", "entrega", "analytics", "teste-pix", "teste-webhook", "webhookshark"])

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const first = pathname.split("/").filter(Boolean)[0] ?? ""
  if (SKIPPED.has(first)) return NextResponse.next()

  try {
    const config = await getTrafficConfig()
    const decision = decideTraffic(config, {
      path: pathname,
      userAgent: request.headers.get("user-agent") ?? "",
      country: (request.headers.get("x-vercel-ip-country") ?? "").trim().toUpperCase(),
    })

    if (!decision.allowed) {
      const { blockAction, redirectUrl } = decision.rules
      if (blockAction === "redirect" && redirectUrl) {
        const target = new URL(redirectUrl, request.url)
        const sameDestination = target.origin === request.nextUrl.origin && target.pathname === pathname
        if (!sameDestination) {
          // Mantém os parâmetros de campanha no desvio para não perder atribuição.
          for (const [key, value] of new URLSearchParams(search)) {
            if (!target.searchParams.has(key)) target.searchParams.set(key, value)
          }
          const response = NextResponse.redirect(target, 302)
          response.headers.set("Cache-Control", "no-store")
          return response
        }
      } else {
        const response = NextResponse.rewrite(new URL("/__traffic-blocked", request.url), { status: 404 })
        response.headers.set("Cache-Control", "no-store")
        return response
      }
    }

    const response = NextResponse.next()
    if (decision.rules.noindex) response.headers.set("X-Robots-Tag", "noindex, nofollow")
    return response
  } catch {
    return NextResponse.next()
  }
}

export const config = {
  matcher: ["/((?!_next/|favicon|.*\\..*).*)"],
}
