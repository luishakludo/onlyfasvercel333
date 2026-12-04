import { notFound } from "next/navigation"
import { getSalesPage } from "@/lib/admin/store"
import { TEMPLATES } from "@/lib/admin/templates"
import PrivSalesPage from "./priv-sales-page"

export async function SalesPageRoute({ slug }: { slug: string }) {
  const page = await getSalesPage(slug)
  if (!page || !page.active) notFound()
  return <PrivSalesPage slug={page.slug} assets={TEMPLATES[page.template].assets} prices={page.prices} />
}
