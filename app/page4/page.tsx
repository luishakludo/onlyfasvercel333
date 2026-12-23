import type { Metadata } from "next"
import { SalesPageRoute } from "@/components/priv/sales-page-route"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function SalesPageFour() {
  return <SalesPageRoute slug="page4" />
}
