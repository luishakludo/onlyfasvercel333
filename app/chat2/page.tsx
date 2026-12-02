import { runRedirector } from "@/lib/painel/redirect"

export const dynamic = "force-dynamic"

export default async function Chat2RedirectPage() {
  return runRedirector("chat2")
}
