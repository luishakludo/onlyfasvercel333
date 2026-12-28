import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { SalesPageRoute as InPrivSalesPageRoute } from "@/components/page/sales-page-route"
import { getSalesPage } from "@/lib/admin/store"
import { getExitChat } from "@/lib/members/config"
import { resolveAssets } from "@/lib/admin/templates"
import { resolveCreator } from "@/lib/page/profile-copy"
import { currencyForCountry } from "@/lib/pricing/currencies"
import { getRates } from "@/lib/pricing/rates"
import { buildPricingTable } from "@/lib/pricing/resolve"
import PrivSalesPage from "./priv-sales-page"

// Páginas que usam a tabela de preços por país/moeda da /page (todas as moedas da Stripe) em vez da conversão fixa do priv.
const LOCALIZED_PRICING_SLUGS = ["page4", "priv-en5", "priv-en6", "priv-en12", "priv-en13", "priv-en14"]

export async function SalesPageRoute({ slug }: { slug: string }) {
  const page = await getSalesPage(slug)
  if (!page || !page.active) notFound()
  if (page.design === "inpriv") return <InPrivSalesPageRoute slug={page.slug} />

  let initialTable
  if (LOCALIZED_PRICING_SLUGS.includes(page.slug)) {
    const country = ((await headers()).get("x-vercel-ip-country") ?? "").toUpperCase()
    initialTable = buildPricingTable(page, currencyForCountry(country), await getRates(), country)
  }

  const assets = resolveAssets(page)
  const savedChat = await getExitChat(page.slug)
  // Atendente é a própria modelo da página, a menos que o painel tenha definido outro nome/foto.
  const model = resolveCreator(page.slug, page.creator)
  const exitChat = savedChat && {
    ...savedChat,
    botName: savedChat.botName && savedChat.botName !== "Support" ? savedChat.botName : model.name,
    botAvatar: savedChat.botAvatar || assets.profileImage,
  }

  return (
    <PrivSalesPage
      slug={page.slug}
      assets={assets}
      prices={page.prices}
      initialTable={initialTable}
      exitChat={exitChat}
    />
  )
}
