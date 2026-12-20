"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { LoaderCircle, LockKeyhole } from "lucide-react"
import { ErrorNote } from "@/components/admin/clay"

export function AmabelLogin() {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/amabel/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        setError(data?.error ?? "Não foi possível entrar.")
        return
      }
      router.refresh()
    } catch {
      setError("Sem conexão. Tente de novo.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <form onSubmit={submit} className="clay flex w-full max-w-sm flex-col gap-5 p-6 sm:p-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="clay-chip size-14 rounded-2xl">
            <LockKeyhole className="size-6 text-jade" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold text-balance">Suas métricas</h1>
            <p className="mt-1 text-sm text-ink/60 text-pretty">Digite a senha para ver os números da sua página.</p>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="amabel-password" className="text-sm font-semibold text-ink/75">
            Senha
          </label>
          <input
            id="amabel-password"
            type="password"
            autoComplete="current-password"
            autoFocus
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="clay-input"
          />
        </div>

        {error ? <ErrorNote>{error}</ErrorNote> : null}

        <button type="submit" disabled={loading || !password} className="clay-btn w-full">
          {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          Entrar
        </button>
      </form>
    </main>
  )
}
