"use client"

import Link from "next/link"
import { useState } from "react"

export function AgeGate() {
  const [denied, setDenied] = useState(false)

  return (
    <main className="dark flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <section className="flex w-full max-w-md flex-col items-center gap-8 text-center">
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          Você tem mais de 18 anos?
        </h1>

        <div className="flex w-full flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/page2"
            className="inline-flex min-h-14 flex-1 items-center justify-center rounded-lg bg-emerald-700 px-8 text-base font-semibold text-white transition-colors hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            SIM
          </Link>
          <button
            type="button"
            onClick={() => setDenied(true)}
            className="inline-flex min-h-14 flex-1 items-center justify-center rounded-lg bg-red-700 px-8 text-base font-semibold text-white transition-colors hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            NÃO
          </button>
        </div>

        {denied && (
          <p role="alert" className="text-sm leading-relaxed text-muted-foreground">
            O acesso não está disponível.
          </p>
        )}
      </section>
    </main>
  )
}
