"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Lock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function LoginForm() {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError("")
    const res = await fetch("/api/painel/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }).catch(() => null)
    setLoading(false)
    if (res?.ok) {
      router.refresh()
      setLoading(true)
      setTimeout(() => {
        setLoading(false)
        setError("Senha correta, mas o navegador bloqueou o login dentro do preview. Abra o painel em uma nova aba.")
      }, 2500)
      return
    }
    const data = await res?.json().catch(() => null)
    setError(data?.error ?? "Não foi possível entrar.")
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <form onSubmit={onSubmit} className="flex w-full max-w-sm flex-col gap-6 rounded-xl border border-border bg-card p-8">
        <div className="flex flex-col gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-semibold text-balance">Painel administrativo</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">Digite a senha para ver métricas e controlar as páginas.</p>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="painel-password">Senha</Label>
          <Input
            id="painel-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}{" "}
              {error.includes("nova aba") && (
                <a href="/painel" target="_blank" rel="noopener noreferrer" className="font-medium underline">
                  Abrir em nova aba
                </a>
              )}
            </p>
          )}
        </div>
        <Button type="submit" disabled={loading || !password}>
          {loading ? "Entrando..." : "Entrar"}
        </Button>
      </form>
    </main>
  )
}
