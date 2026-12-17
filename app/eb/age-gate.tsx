"use client"

import Link from "next/link"
import { useState } from "react"

export type GateLocale = "en" | "pt"

type AgeGateCopy = {
  question: string
  yes: string
  no: string
  denied: string
}

const copy: Record<GateLocale, AgeGateCopy> = {
  en: {
    question: "Are you over 18 years old?",
    yes: "YES",
    no: "NO",
    denied: "Access is not available.",
  },
  pt: {
    question: "Você tem mais de 18 anos?",
    yes: "SIM",
    no: "NÃO",
    denied: "O acesso não está disponível.",
  },
}

export function AgeGate({ locale }: { locale: GateLocale }) {
  const [denied, setDenied] = useState(false)
  const text = copy[locale]

  return (
    <main lang={locale} className="dark flex min-h-screen items-center justify-center bg-background px-5 text-foreground">
      <section className="flex w-full max-w-md flex-col items-center gap-8 text-center">
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          {text.question}
        </h1>

        <div className="flex w-full flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/page2"
            className="inline-flex min-h-14 flex-1 items-center justify-center rounded-lg bg-emerald-700 px-8 text-base font-semibold text-white transition-colors hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {text.yes}
          </Link>
          <button
            type="button"
            onClick={() => setDenied(true)}
            className="inline-flex min-h-14 flex-1 items-center justify-center rounded-lg bg-red-700 px-8 text-base font-semibold text-white transition-colors hover:bg-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {text.no}
          </button>
        </div>

        {denied && (
          <p role="alert" className="text-sm leading-relaxed text-muted-foreground">
            {text.denied}
          </p>
        )}
      </section>
    </main>
  )
}
