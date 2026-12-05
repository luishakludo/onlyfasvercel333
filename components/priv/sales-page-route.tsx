import { notFound } from "next/navigation"
import { SalesPageRoute as InPrivSalesPageRoute } from "@/components/page/sales-page-route"
import { getSalesPage } from "@/lib/admin/store"
import { TEMPLATES } from "@/lib/admin/templates"
import PrivSalesPage from "./priv-sales-page"

export async function SalesPageRoute({ slug }: { slug: string }) {
  const page = await getSalesPage(slug)
  if (!page || !page.active) notFound()
  if (page.design === "inpriv") return <InPrivSalesPageRoute slug={page.slug} />
  return <PrivSalesPage slug={page.slug} assets={TEMPLATES[page.template].assets} prices={page.prices} />
}
