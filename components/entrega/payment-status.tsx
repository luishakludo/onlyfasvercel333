"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Check, LoaderCircle, RefreshCw } from "lucide-react"

export type PaymentStatusMode = "waiting" | "failed" | "missing"

const COPY: Record<PaymentStatusMode, { eyebrow: string; title: string; text: string }> = {
  waiting: {
    eyebrow: "Quase lá",
    title: "Estamos confirmando seu pagamento",
    text: "Assim que o banco confirmar, seu acesso é liberado aqui mesmo. Pode deixar esta página aberta, ela atualiza sozinha.",
  },
  failed: {
    eyebrow: "Pagamento não concluído",
    title: "Não conseguimos concluir o pagamento",
    text: "Nenhum valor foi cobrado. Volte para a página da oferta e tente novamente com outro cartão ou forma de pagamento.",
  },
  missing: {
    eyebrow: "Link incompleto",
    title: "Não encontramos o seu pagamento",
    text: "Abra esta página pelo link que você recebe logo após pagar. Se já pagou e o problema continuar, fale com o suporte.",
  },
}

const POLL_INTERVAL_MS = 4000
const MAX_POLLS = 45

export function PaymentStatus({ mode }: { mode: PaymentStatusMode }) {
  const router = useRouter()
  const [refreshing, setRefreshing] = useState(false)
  const [gaveUp, setGaveUp] = useState(false)
  const copy = COPY[mode]

  useEffect(() => {
    if (mode !== "waiting") return
    let polls = 0
    const timer = window.setInterval(() => {
      polls += 1
      router.refresh()
      if (polls >= MAX_POLLS) {
        window.clearInterval(timer)
        setGaveUp(true)
      }
    }, POLL_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [mode, router])

  const refreshNow = () => {
    setRefreshing(true)
    setGaveUp(false)
    router.refresh()
    window.setTimeout(() => setRefreshing(false), 1200)
  }

  return (
    <main className="flex min-h-dvh flex-col items-center px-4 pt-6 pb-10">
      <p className="font-display text-2xl font-extrabold tracking-tight">
        In <span className="text-home-accent">Priv</span>
      </p>

      <section
        className="clay-panel home-pop mt-6 w-full max-w-md overflow-hidden rounded-[2rem]"
        aria-live="polite"
      >
        <div className="relative aspect-[16/9] w-full bg-[#f6dcc3]">
          <Image
            src="/images/home/pending-payment.png"
            alt=""
            fill
            priority
            sizes="(min-width: 448px) 448px, 100vw"
            className="object-cover"
          />
        </div>

        <div className="flex flex-col items-center px-6 pt-6 pb-7 text-center">
          <p className="text-xs font-bold tracking-[0.18em] text-home-accent-deep uppercase">{copy.eyebrow}</p>
          <h1 className="font-display mt-2 text-balance text-3xl leading-tight font-extrabold">{copy.title}</h1>
          <p className="mt-3 text-pretty text-base leading-relaxed text-home-muted">{copy.text}</p>

          {mode === "waiting" && (
            <ol className="clay-well mt-6 flex w-full flex-col gap-3 p-4 text-left text-sm font-semibold">
              <Step state="done" label="Pagamento enviado" />
              <Step state={gaveUp ? "idle" : "active"} label="Confirmando com o banco" />
              <Step state="idle" label="Acesso liberado" />
            </ol>
          )}

          {mode === "waiting" && gaveUp && (
            <p className="mt-4 text-sm text-home-muted">
              Está demorando mais que o normal. Toque em atualizar em alguns instantes.
            </p>
          )}

          {mode === "waiting" && (
            <button
              type="button"
              onClick={refreshNow}
              disabled={refreshing}
              className="clay-orange home-pill mt-6 flex min-h-12 w-full items-center justify-center gap-2 px-6 text-base font-bold disabled:opacity-70"
            >
              <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
              Atualizar agora
            </button>
          )}

          {mode === "failed" && (
            <button
              type="button"
              onClick={() => window.history.back()}
              className="clay-orange home-pill mt-6 flex min-h-12 w-full items-center justify-center px-6 text-base font-bold"
            >
              Voltar e tentar de novo
            </button>
          )}
        </div>
      </section>

      <p className="mt-6 max-w-xs text-center text-xs leading-relaxed text-home-muted">
        Pagamento processado com segurança pela Stripe.
      </p>
    </main>
  )
}

function Step({ state, label }: { state: "done" | "active" | "idle"; label: string }) {
  return (
    <li className="flex items-center gap-3">
      <span
        className={
          state === "done"
            ? "flex size-6 items-center justify-center rounded-full bg-home-accent text-white"
            : state === "active"
              ? "flex size-6 items-center justify-center rounded-full bg-[#fde3cc] text-home-accent-deep"
              : "flex size-6 items-center justify-center rounded-full border border-[#e8be96]/60 bg-white/60"
        }
        aria-hidden="true"
      >
        {state === "done" && <Check className="size-3.5" strokeWidth={3} />}
        {state === "active" && <LoaderCircle className="size-3.5 animate-spin" />}
      </span>
      <span className={state === "idle" ? "text-home-muted" : "text-home-ink"}>{label}</span>
    </li>
  )
}
