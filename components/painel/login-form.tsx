"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CircleNotch, Fire, Lock } from "@phosphor-icons/react"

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
    if (res?.ok) {
      router.refresh()
      setTimeout(() => {
        setLoading(false)
        setError("Senha correta, mas o navegador bloqueou o login dentro do preview. Abra o painel em uma nova aba.")
      }, 2500)
      return
    }
    setLoading(false)
    const data = await res?.json().catch(() => null)
    setError(data?.error ?? "Não foi possível entrar.")
    setPassword("")
  }

  return (
    <div className="skeu-app flex min-h-dvh items-center justify-center p-4 text-[#0b0b0b]">
      <form onSubmit={onSubmit} className="skeu-panel w-full max-w-sm p-6">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="skeu-chip mb-3 flex h-12 w-12 items-center justify-center">
            <Fire className="h-6 w-6 text-white" weight="fill" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            painel<span className="text-[#f56708]">/adm</span>
          </h1>
          <p className="mt-1 text-sm text-[#0b0b0b]/55">Área restrita. Digite a senha para continuar.</p>
        </div>

        <label htmlFor="painel-password" className="mb-1.5 block text-sm font-semibold">
          Senha
        </label>
        <div className="skeu-inset flex items-center gap-2 px-3">
          <Lock className="h-4 w-4 shrink-0 text-[#0b0b0b]/40" weight="bold" />
          <input
            id="painel-password"
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            autoFocus
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError("")
            }}
            placeholder="••••••••"
            className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-[#0b0b0b]/30"
          />
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm font-medium text-red-600">
            {error}{" "}
            {error.includes("nova aba") && (
              <a href="/painel" target="_blank" rel="noopener noreferrer" className="underline">
                Abrir em nova aba
              </a>
            )}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || !password.trim()}
          className="skeu-btn-primary mt-5 flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          {loading && <CircleNotch className="h-4 w-4 animate-spin" />}
          Entrar
        </button>
      </form>
    </div>
  )
}
