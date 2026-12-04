import type { Metadata } from "next"
import { SalesPageRoute } from "@/components/page/sales-page-route"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

// Cópia independente da priv-en5. Mantém o slug original apenas para reaproveitar
// ofertas, checkout e entrega já configurados, sem criar nada novo no banco.
export default function SalesPageCopy() {
  return <SalesPageRoute slug="priv-en5" />
}
