import { notFound } from "next/navigation"
import { BUILTIN_REDIRECTOR_SLUGS } from "@/lib/painel/defaults"
import { runRedirector } from "@/lib/painel/redirect"

export const dynamic = "force-dynamic"

export default async function CustomRedirectorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (BUILTIN_REDIRECTOR_SLUGS.includes(slug)) notFound()
  return runRedirector(slug)
}
