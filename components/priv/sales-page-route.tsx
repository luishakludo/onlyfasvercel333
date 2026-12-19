import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { SalesPageRoute as InPrivSalesPageRoute } from "@/components/page/sales-page-route"
import { getSalesPage } from "@/lib/admin/store"
import { getExitChat } from "@/lib/members/config"
import { resolveAssets } from "@/lib/admin/templates"
import { currencyForCountry } from "@/lib/pricing/currencies"
import { getRates } from "@/lib/pricing/rates"
import { buildPricingTable } from "@/lib/pricing/resolve"
import PrivSalesPage from "./priv-sales-page"

// Páginas que usam a tabela de preços por país/moeda da /page (todas as moedas da Stripe) em vez da conversão fixa do priv.
const LOCALIZED_PRICING_SLUGS = ["page4", "priv-en5", "priv-en6"]

export async function SalesPageRoute({ slug }: { slug: string }) {
  const page = await getSalesPage(slug)
  if (!page || !page.active) notFound()
  if (page.design === "inpriv") return <InPrivSalesPageRoute slug={page.slug} />

  let initialTable
  if (LOCALIZED_PRICING_SLUGS.includes(page.slug)) {
    const country = ((await headers()).get("x-vercel-ip-country") ?? "").toUpperCase()
    initialTable = buildPricingTable(page, currencyForCountry(country), await getRates(), country)
  }

  const exitChat = await getExitChat(page.slug)

  return (
    <PrivSalesPage
      slug={page.slug}
      assets={resolveAssets(page)}
      prices={page.prices}
      initialTable={initialTable}
      exitChat={exitChat}
    />
  )
}
