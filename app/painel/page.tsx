import { LoginForm } from "@/components/painel/login-form"
import { PainelShell } from "@/components/painel/painel-shell"
import { isPainelAuthed } from "@/lib/painel/auth"

export const dynamic = "force-dynamic"

export default async function PainelPage() {
  if (!(await isPainelAuthed())) return <LoginForm />
  return <PainelShell />
}
