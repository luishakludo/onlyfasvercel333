import { runRedirector } from "@/lib/admin/redirect"

export const dynamic = "force-dynamic"

export default async function Chat5RedirectPage() {
  return runRedirector("chat5")
}
