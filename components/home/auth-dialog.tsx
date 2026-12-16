"use client"

import { useState } from "react"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { emailSchema, passwordSchema, signIn, signUp, usernameSchema } from "@/lib/home/session"
import { cn } from "@/lib/utils"

export type AuthMode = "login" | "signup"

type AuthDialogProps = {
  initialMode: AuthMode
  onClose: () => void
  onSuccess: () => void
}

const fieldClass =
  "clay-well flex h-12 items-center gap-1 px-4 focus-within:ring-2 focus-within:ring-home-accent"
const inputClass =
  "h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-home-muted/70"

export function AuthDialog({ initialMode, onClose, onSuccess }: AuthDialogProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [wantsEmail, setWantsEmail] = useState(false)
  const [email, setEmail] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const isSignup = mode === "signup"

  function changeMode(next: AuthMode) {
    setMode(next)
    setError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const parsedUsername = usernameSchema.safeParse(username)
    if (!parsedUsername.success) {
      setError(parsedUsername.error.issues[0].message)
      return
    }

    if (!isSignup) {
      if (!password) {
        setError("Digite sua senha.")
        return
      }
      setPending(true)
      const result = await signIn({ username: parsedUsername.data, password })
      setPending(false)
      if (!result.ok) return setError(result.error)
      return onSuccess()
    }

    const parsedPassword = passwordSchema.safeParse(password)
    if (!parsedPassword.success) {
      setError(parsedPassword.error.issues[0].message)
      return
    }
    if (password !== confirm) {
      setError("As senhas não são iguais.")
      return
    }
    let optionalEmail: string | undefined
    if (wantsEmail && email.trim()) {
      const parsedEmail = emailSchema.safeParse(email)
      if (!parsedEmail.success) {
        setError(parsedEmail.error.issues[0].message)
        return
      }
      optionalEmail = parsedEmail.data
    }

    setPending(true)
    const result = await signUp({ username: parsedUsername.data, password, email: optionalEmail })
    setPending(false)
    if (!result.ok) return setError(result.error)
    onSuccess()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto border-0 bg-transparent p-0 shadow-none sm:max-w-md">
        <div className="clay-panel flex flex-col gap-5 p-6">
          <div className="flex flex-col gap-1 pr-6">
            <DialogTitle className="font-display text-2xl font-extrabold">
              {isSignup ? "Criar sua conta" : "Entrar na In Priv"}
            </DialogTitle>
            <DialogDescription className="text-[15px] leading-relaxed text-home-muted">
              {isSignup
                ? "Só um @ e uma senha. Leva segundos."
                : "Use o seu @ e a sua senha."}
            </DialogDescription>
          </div>

          <div role="tablist" aria-label="Entrar ou criar conta" className="clay-well grid grid-cols-2 gap-1 rounded-full p-1">
            {(["signup", "login"] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={mode === item}
                onClick={() => changeMode(item)}
                className={cn(
                  "h-11 rounded-full text-sm font-semibold transition-colors",
                  mode === item ? "clay-key text-home-ink" : "text-home-muted",
                )}
              >
                {item === "signup" ? "Criar conta" : "Entrar"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-2">
              <Label htmlFor="auth-username" className="text-sm font-semibold">
                Nome de usuário
              </Label>
              <div className={fieldClass}>
                <span aria-hidden="true" className="text-lg font-bold text-home-accent-deep">
                  @
                </span>
                <input
                  id="auth-username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={21}
                  placeholder="seuusuario"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="auth-password" className="text-sm font-semibold">
                Senha
              </Label>
              <div className={fieldClass}>
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  placeholder={isSignup ? "Mínimo de 8 caracteres" : "Sua senha"}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  className="grid size-9 place-items-center rounded-full text-home-muted"
                >
                  {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
            </div>

            {isSignup && (
              <>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="auth-confirm" className="text-sm font-semibold">
                    Repetir senha
                  </Label>
                  <div className={fieldClass}>
                    <input
                      id="auth-confirm"
                      type={showPassword ? "text" : "password"}
                      value={confirm}
                      onChange={(event) => setConfirm(event.target.value)}
                      autoComplete="new-password"
                      placeholder="Digite a senha de novo"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id="auth-wants-email"
                      checked={wantsEmail}
                      onCheckedChange={(checked) => setWantsEmail(checked === true)}
                      className="size-5"
                    />
                    <Label htmlFor="auth-wants-email" className="text-[15px] leading-snug font-medium">
                      Quero cadastrar um e-mail (opcional)
                    </Label>
                  </div>
                  {wantsEmail && (
                    <div className="flex flex-col gap-2">
                      <div className={fieldClass}>
                        <input
                          id="auth-email"
                          type="email"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          autoComplete="email"
                          aria-label="E-mail"
                          placeholder="voce@email.com"
                          className={inputClass}
                        />
                      </div>
                      <p className="text-sm text-home-muted">Serve só para você lembrar da sua conta.</p>
                    </div>
                  )}
                </div>
              </>
            )}

            {error && (
              <p role="alert" className="clay-well px-4 py-3 text-sm font-semibold text-home-accent-deep">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="clay-orange flex h-13 items-center justify-center gap-2 text-base font-bold disabled:opacity-70"
            >
              {pending && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
              {isSignup ? "Criar conta" : "Entrar"}
            </button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
