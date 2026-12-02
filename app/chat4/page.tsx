import { runRedirector } from "@/lib/painel/redirect"

export const dynamic = "force-dynamic"

export default async function Chat4RedirectPage() {
  return runRedirector("chat4")
}
