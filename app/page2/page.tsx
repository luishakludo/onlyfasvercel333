import type { Metadata } from "next"
import { headers } from "next/headers"
import { SalesPageRoute } from "@/components/page/sales-page-route"

export const dynamic = "force-dynamic"

const TITLE = "Emar B | Privacy"
const DESCRIPTION = "Conteúdo exclusivo e privado. Acesse agora."
const PREVIEW_IMAGE = "/images/page2-profile.jpg"

// Sem og:image explícito, Facebook/WhatsApp pegam a primeira imagem da página (o banner de capa).
// Aqui a Page 2 declara a própria preview, com a foto de perfil em vez do banner.
export async function generateMetadata(): Promise<Metadata> {
  const h = await headers()
  const host = h.get("x-forwarded-host") ?? h.get("host")
  const proto = h.get("x-forwarded-proto") ?? "https"
  const origin = host ? `${proto}://${host}` : undefined

  return {
    ...(origin ? { metadataBase: new URL(origin) } : {}),
    title: TITLE,
    description: DESCRIPTION,
    robots: { index: false, follow: false },
    openGraph: {
      type: "website",
      title: TITLE,
      description: DESCRIPTION,
      siteName: "Privacy",
      images: [{ url: PREVIEW_IMAGE, width: 480, height: 480, alt: "Emar B" }],
    },
    twitter: {
      card: "summary",
      title: TITLE,
      description: DESCRIPTION,
      images: [PREVIEW_IMAGE],
    },
  }
}

export default function SalesPageTwo() {
  return <SalesPageRoute slug="page2" />
}
