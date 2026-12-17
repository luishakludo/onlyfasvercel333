import { runRedirector } from "@/lib/admin/redirect"

export const dynamic = "force-dynamic"

export default async function NatallyRedirectPage() {
  return runRedirector("natally")
}
