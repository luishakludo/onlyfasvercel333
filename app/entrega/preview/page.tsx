import type { Metadata } from "next"
import { MeetingUpsell } from "@/components/entrega/meeting-upsell"
import { getSalesPage } from "@/lib/admin/store"
import { resolveAssets } from "@/lib/admin/templates"
import { resolveCreator } from "@/lib/page/profile-copy"
import { MEETING_UPSELL } from "@/lib/members/meeting"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Prévia do upsell",
  robots: { index: false, follow: false },
}

/** Mostra a oferta do encontro virtual como o cliente vê, sem pagamento. Use ?page=priv-en6 para trocar a modelo. */
export default async function MeetingPreviewPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: requested } = await searchParams
  const slug = requested && MEETING_UPSELL.slugs.includes(requested) ? requested : MEETING_UPSELL.slugs[0]
  const page = await getSalesPage(slug).catch(() => null)
  const creator = resolveCreator(slug, page?.creator)
  const image = page ? resolveAssets(page).profileImage : undefined

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-sm text-home-muted">
        Prévia de <strong className="text-home-ink">{slug}</strong>. Troque com <code>?page=priv-en6</code>.
      </p>
      <MeetingUpsell refId="preview" creatorName={creator.name} creatorImage={image} preview />
    </main>
  )
}
