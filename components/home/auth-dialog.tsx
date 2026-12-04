"use client"

import { useState } from "react"
import { z } from "zod"
import { Loader2 } from "lucide-react"
import { getSupabaseClient } from "@/lib/supabase/client"
import type { HomeRole } from "@/lib/home/use-home-user"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export type AuthMode = "login" | "signup"

type AuthDialogProps = {
  initialMode: AuthMode
  initialRole: HomeRole
  onClose: () => void
}

const loginSchema = z.object({
  email: z.string().trim().email("Digite um e-mail válido."),
  password: z.string().min(1, "Digite sua senha."),
})

const signupSchema = z.object({
  name: z.string().trim().min(2, "Digite seu nome."),
  email: z.string().trim().email("Digite um e-mail válido."),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
})

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.]{3,20}$/, "O usuário deve ter de 3 a 20 letras minúsculas, números, ponto ou _.")

function translateError(message: string) {
  const text = message.toLowerCase()
  if (text.includes("invalid login credentials")) return "E-mail ou senha incorretos."
  if (text.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar. Procure a mensagem na sua caixa de entrada."
  if (text.includes("already registered")) return "Este e-mail já tem conta. Entre com sua senha."
  if (text.includes("rate limit") || text.includes("too many")) return "Muitas tentativas. Aguarde um instante e tente de novo."
  if (text.includes("is invalid") || text.includes("email_address_invalid")) return "Esse e-mail não foi aceito. Use um e-mail real."
  if (text.includes("password") && (text.includes("weak") || text.includes("least"))) return "Senha muito fraca. Use pelo menos 8 caracteres."
  if (text.includes("signups not allowed") || text.includes("signup is disabled")) return "Os cadastros estão desativados no momento."
  return "Não foi possível concluir agora. Tente novamente."
}

export function AuthDialog({ initialMode, initialRole, onClose }: AuthDialogProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [role, setRole] = useState<HomeRole>(initialRole)
  const [name, setName] = useState("")
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const isSignup = mode === "signup"

  function switchMode(next: AuthMode) {
    setMode(next)
    setError(null)
    setInfo(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setInfo(null)

    const supabase = getSupabaseClient()

    if (!isSignup) {
      const parsed = loginSchema.safeParse({ email, password })
      if (!parsed.success) {
        setError(parsed.error.issues[0].message)
        return
      }
      setLoading(true)
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      })
      setLoading(false)
      if (signInError) {
        setError(translateError(signInError.message))
        return
      }
      onClose()
      return
    }

    const parsed = signupSchema.safeParse({ name, email, password })
    if (!parsed.success) {
      setError(parsed.error.issues[0].message)
      return
    }

    let handle: string | undefined
    if (role === "creator") {
      const parsedHandle = usernameSchema.safeParse(username)
      if (!parsedHandle.success) {
        setError(parsedHandle.error.issues[0].message)
        return
      }
      handle = parsedHandle.data
    }

    setLoading(true)
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.name, role, username: handle },
        emailRedirectTo: `${window.location.origin}/home`,
      },
    })
    setLoading(false)

    if (signUpError) {
      setError(translateError(signUpError.message))
      return
    }
    if (data.user && data.user.identities?.length === 0) {
      setError("Este e-mail já tem conta. Entre com sua senha.")
      return
    }
    if (data.session) {
      onClose()
      return
    }
    setInfo("Conta criada. Enviamos um link de confirmação para o seu e-mail. Depois de confirmar, é só entrar.")
    setMode("login")
    setPassword("")
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] gap-5 overflow-y-auto rounded-3xl border-0 bg-home-surface p-6 text-home-ink sm:max-w-md">
        <DialogHeader className="gap-1 text-left">
          <DialogTitle className="text-2xl font-extrabold tracking-tight">
            {isSignup ? "Criar sua conta" : "Entrar"}
          </DialogTitle>
          <DialogDescription className="text-home-muted">
            {isSignup
              ? "Leva menos de um minuto. Escolha como você quer usar a plataforma."
              : "Use o e-mail e a senha da sua conta."}
          </DialogDescription>
        </DialogHeader>

        {isSignup && (
          <div role="radiogroup" aria-label="Tipo de conta" className="grid grid-cols-2 gap-2 rounded-2xl bg-home-bg p-1">
            {(
              [
                { value: "fan", label: "Quero assinar" },
                { value: "creator", label: "Sou criador(a)" },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={role === option.value}
                onClick={() => setRole(option.value)}
                className={`rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  role === option.value ? "bg-home-surface text-home-ink shadow-sm" : "text-home-muted"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {isSignup && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="home-name">Nome</Label>
              <Input
                id="home-name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="h-11 rounded-xl border-home-ink/15 bg-home-bg"
              />
            </div>
          )}

          {isSignup && role === "creator" && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="home-username">Seu @ de criador(a)</Label>
              <div className="flex h-11 items-center rounded-xl border border-home-ink/15 bg-home-bg px-3 focus-within:ring-2 focus-within:ring-home-accent">
                <span className="text-home-muted" aria-hidden="true">
                  @
                </span>
                <input
                  id="home-username"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="h-full flex-1 bg-transparent pl-1 text-sm outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="home-email">E-mail</Label>
            <Input
              id="home-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 rounded-xl border-home-ink/15 bg-home-bg"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="home-password">Senha</Label>
            <Input
              id="home-password"
              type="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-11 rounded-xl border-home-ink/15 bg-home-bg"
            />
            {isSignup && <p className="text-xs text-home-muted">Mínimo de 8 caracteres.</p>}
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-home-accent/10 px-3 py-2 text-sm font-medium text-home-ink">
              {error}
            </p>
          )}
          {info && (
            <p role="status" className="rounded-xl bg-home-bg px-3 py-2 text-sm font-medium text-home-ink">
              {info}
            </p>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="h-12 rounded-full bg-home-accent text-base font-bold text-home-surface hover:bg-home-accent/90"
          >
            {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {isSignup ? (role === "creator" ? "Criar conta de criador(a)" : "Criar conta") : "Entrar"}
          </Button>
        </form>

        <p className="text-center text-sm text-home-muted">
          {isSignup ? "Já tem conta?" : "Ainda não tem conta?"}{" "}
          <button
            type="button"
            onClick={() => switchMode(isSignup ? "login" : "signup")}
            className="font-bold text-home-accent underline-offset-4 hover:underline"
          >
            {isSignup ? "Entrar" : "Criar conta"}
          </button>
        </p>
      </DialogContent>
    </Dialog>
  )
}
