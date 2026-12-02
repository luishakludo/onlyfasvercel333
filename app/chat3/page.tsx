import { runRedirector } from "@/lib/admin/redirect"

export const dynamic = "force-dynamic"

export default async function Chat3RedirectPage() {
  return runRedirector("chat3")
}
