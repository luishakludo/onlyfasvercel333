import { runRedirector } from "@/lib/admin/redirect"

export const dynamic = "force-dynamic"

export default async function Chat1RedirectPage() {
  return runRedirector("chat1")
}
