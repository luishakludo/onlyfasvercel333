import { getSalesPage } from "@/lib/admin/store"
import { pagePath } from "@/lib/admin/types"
import { resolveAssets } from "@/lib/admin/templates"
import { resolveCreator } from "@/lib/page/profile-copy"
import { getMembersConfig } from "./config"
import { ownedPlan, type GrantInput } from "./entitlements"
import { planRank, type Plan, type UpsellOffer } from "./types"

export type UpsellView = {
  id: string
  title: string
  description: string
  image: string
  buttonLabel: string
  plan: Plan
  currency: "USD" | "BRL"
  price: number
  oldPrice: number
  modelName: string
  targetPage: string
}

function currencyFor(offer: UpsellOffer, paidCurrency: string | undefined): "USD" | "BRL" | null {
  if (paidCurrency === "BRL" && offer.priceBrl > 0) return "BRL"
  return offer.priceUsd > 0 ? "USD" : offer.priceBrl > 0 ? "BRL" : null
}

/** Ofertas que ainda fazem sentido para quem acabou de comprar: ativas, de uma página ativa e que ele ainda não possui. */
export async function eligibleOffers(grant: GrantInput, accountId: string | null): Promise<{ offer: UpsellOffer; view: UpsellView }[]> {
  const config = await getMembersConfig()
  if (!config.upsell.enabled) return []

  const result: { offer: UpsellOffer; view: UpsellView }[] = []
  for (const offer of config.upsell.offers) {
    if (!offer.active || !offer.targetPage) continue
    if (offer.showOn.length > 0 && !offer.showOn.includes(grant.pageSlug)) continue
    if (offer.targetPage === grant.pageSlug && planRank(offer.plan) <= planRank(grant.plan)) continue

    const page = await getSalesPage(offer.targetPage)
    if (!page?.active) continue
    const currency = currencyFor(offer, grant.currency)
    if (!currency) continue

    if (accountId) {
      const owned = await ownedPlan(accountId, offer.targetPage).catch(() => null)
      if (owned && planRank(owned) >= planRank(offer.plan)) continue
    }

    const creator = resolveCreator(page.slug, page.creator)
    result.push({
      offer,
      view: {
        id: offer.id,
        title: offer.title || creator.name,
        description: offer.description,
        image: offer.image || resolveAssets(page).profileImage,
        buttonLabel: offer.buttonLabel,
        plan: offer.plan,
        currency,
        price: currency === "BRL" ? offer.priceBrl : offer.priceUsd,
        oldPrice: currency === "BRL" ? 0 : offer.oldPriceUsd,
        modelName: creator.name,
        targetPage: pagePath(page),
      },
    })
  }
  return result
}
