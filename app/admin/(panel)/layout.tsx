import { isAdminAuthed } from "@/lib/admin/auth"
import { AdminShell } from "@/components/admin/admin-shell"
import { LoginCard } from "@/components/admin/login-card"

export const dynamic = "force-dynamic"

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdminAuthed())) return <LoginCard />
  return <AdminShell>{children}</AdminShell>
}
