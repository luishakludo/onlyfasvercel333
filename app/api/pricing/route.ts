import { NextResponse } from "next/server"
import { getSalesPage } from "@/lib/admin/store"
import { currencyForCountry, isSupportedCurrency, normalizeCurrency } from "@/lib/pricing/currencies"
import { getRates } from "@/lib/pricing/rates"
import { buildPricingTable } from "@/lib/pricing/resolve"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const slug = url.searchParams.get("slug") ?? ""
  const page = slug ? await getSalesPage(slug).catch(() => null) : null
  if (!page || !page.active) return NextResponse.json({ error: "Página não encontrada." }, { status: 404 })

  const country = (request.headers.get("x-vercel-ip-country") ?? "").toUpperCase()
  const requested = url.searchParams.get("currency")?.toUpperCase()
  const currency = isSupportedCurrency(requested) ? normalizeCurrency(requested) : currencyForCountry(country)

  const table = buildPricingTable(page, currency, await getRates(), country)
  return NextResponse.json(table, { headers: { "Cache-Control": "private, no-store" } })
}
