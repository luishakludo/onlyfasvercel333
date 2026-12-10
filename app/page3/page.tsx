import type { Metadata } from "next"
import { SalesPageRoute } from "@/components/page/sales-page-route"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function SalesPageThree() {
  return <SalesPageRoute slug="page3" />
}
