import { runRedirector } from "@/lib/painel/redirect"

export const dynamic = "force-dynamic"

export default async function NatallyRedirectPage() {
  return runRedirector("natally")
}
