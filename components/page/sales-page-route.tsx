import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { getSalesPage } from "@/lib/admin/store"
import { resolveAssets } from "@/lib/admin/templates"
import { resolveCreator } from "@/lib/page/profile-copy"
import { currencyForCountry } from "@/lib/pricing/currencies"
import { getRates } from "@/lib/pricing/rates"
import { buildPricingTable } from "@/lib/pricing/resolve"
import { STRIPE_PUBLISHABLE_KEY } from "@/lib/stripe/keys"
import PrivSalesPage from "./priv-sales-page"

// Página In Priv: preços, moedas, mídias e perfil vêm do banco (painel admin); o código só guarda o padrão.
export async function SalesPageRoute({ slug }: { slug: string }) {
  const page = await getSalesPage(slug)
  if (!page || !page.active) notFound()

  const country = ((await headers()).get("x-vercel-ip-country") ?? "").toUpperCase()
  const initialTable = buildPricingTable(page, currencyForCountry(country), await getRates(), country)

  return (
    <PrivSalesPage
      slug={page.slug}
      look={page.look}
      assets={resolveAssets(page)}
      creator={resolveCreator(page.slug, page.creator)}
      publishableKey={STRIPE_PUBLISHABLE_KEY}
      initialTable={initialTable}
    />
  )
}
