import type { Metadata } from "next"
import { MeetingUpsell } from "@/components/entrega/meeting-upsell"
import { getSalesPage } from "@/lib/admin/store"
import { resolveAssets } from "@/lib/admin/templates"
import { resolveCreator } from "@/lib/page/profile-copy"
import { currencyForCountry, isSupportedCurrency } from "@/lib/pricing/currencies"
import { MEETING_UPSELL } from "@/lib/members/meeting"
import { resolveMeetingOffer } from "@/lib/members/meeting-offer"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Prévia do upsell",
  robots: { index: false, follow: false },
}

/**
 * Mostra a oferta do encontro virtual como o cliente vê, sem pagamento.
 * ?page=priv-en6 troca a modelo, ?country=MX simula o país (idioma e moeda) e ?currency=EUR força a moeda paga.
 */
export default async function MeetingPreviewPage({ searchParams }: { searchParams: Promise<{ page?: string; country?: string; currency?: string }> }) {
  const { page: requested, country: requestedCountry, currency: requestedCurrency } = await searchParams
  const slug = requested && MEETING_UPSELL.slugs.includes(requested) ? requested : MEETING_UPSELL.slugs[0]
  const page = await getSalesPage(slug).catch(() => null)
  const creator = resolveCreator(slug, page?.creator)
  const image = page ? resolveAssets(page).profileImage : undefined

  const country = (requestedCountry ?? "").toUpperCase().slice(0, 2)
  const paid = requestedCurrency?.toUpperCase()
  const offer = await resolveMeetingOffer({ paidCurrency: paid, geo: { country, acceptLanguage: "pt-BR" } })
  const simulated = isSupportedCurrency(paid) ? paid : currencyForCountry(country)

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-sm text-home-muted">
        Prévia de <strong className="text-home-ink">{slug}</strong> em <strong className="text-home-ink">{simulated}</strong> ({offer.locale}). Troque com{" "}
        <code>?page=priv-en6&amp;country=MX</code> ou <code>&amp;currency=EUR</code>.
      </p>
      <MeetingUpsell refId="preview" creatorName={creator.name} creatorImage={image} locale={offer.locale} currency={offer.currency} minor={offer.minor} preview />
    </main>
  )
}
