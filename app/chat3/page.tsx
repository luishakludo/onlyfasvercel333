import { runRedirector } from "@/lib/painel/redirect"

export const dynamic = "force-dynamic"

export default async function Chat3RedirectPage() {
  return runRedirector("chat3")
}
