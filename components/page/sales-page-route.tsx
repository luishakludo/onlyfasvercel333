import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { getSalesPage } from "@/lib/admin/store"
import { SLUG_ASSET_OVERRIDES, TEMPLATES } from "@/lib/admin/templates"
import { currencyForCountry } from "@/lib/pricing/currencies"
import { getRates } from "@/lib/pricing/rates"
import { buildPricingTable } from "@/lib/pricing/resolve"
import { STRIPE_PUBLISHABLE_KEY } from "@/lib/stripe/keys"
import PrivSalesPage from "./priv-sales-page"

// Página In Priv: preços, moedas e ofertas vêm do banco (painel admin); nada fica fixo no código.
export async function SalesPageRoute({ slug }: { slug: string }) {
  const page = await getSalesPage(slug)
  if (!page || !page.active) notFound()

  const country = ((await headers()).get("x-vercel-ip-country") ?? "").toUpperCase()
  const initialTable = buildPricingTable(page, currencyForCountry(country), await getRates(), country)

  const assets = { ...TEMPLATES[page.template].assets, ...SLUG_ASSET_OVERRIDES[page.slug] }

  return (
    <PrivSalesPage
      slug={page.slug}
      assets={assets}
      publishableKey={STRIPE_PUBLISHABLE_KEY}
      initialTable={initialTable}
    />
  )
}
