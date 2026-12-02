import { runRedirector } from "@/lib/admin/redirect"

export const dynamic = "force-dynamic"

export default async function Natally3RedirectPage() {
  return runRedirector("natally3")
}
