import { isAmabelAuthed } from "@/lib/amabel/auth"
import { AmabelDashboard } from "@/components/amabel/dashboard"
import { AmabelLogin } from "@/components/amabel/login"

export const dynamic = "force-dynamic"

export default async function AmabelPage() {
  if (!(await isAmabelAuthed())) return <AmabelLogin />
  return <AmabelDashboard />
}
