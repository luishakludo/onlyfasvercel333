import { runRedirector } from "@/lib/painel/redirect"

export const dynamic = "force-dynamic"

export default async function Natally2RedirectPage() {
  return runRedirector("natally2")
}
