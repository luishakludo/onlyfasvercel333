import { notFound } from "next/navigation"
import { SalesPageRoute } from "@/components/priv/sales-page-route"
import { BUILTIN_PAGE_SLUGS } from "@/lib/painel/defaults"

export const dynamic = "force-dynamic"

export default async function CustomSalesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (BUILTIN_PAGE_SLUGS.includes(slug)) notFound()
  return <SalesPageRoute slug={slug} />
}
