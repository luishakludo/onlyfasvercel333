"use client"

import { Sparkles } from "lucide-react"

type CreatorCtaProps = {
  onStart: () => void
}

export function CreatorCta({ onStart }: CreatorCtaProps) {
  return (
    <section
      aria-labelledby="creator-cta-title"
      className="flex flex-col gap-4 rounded-3xl bg-home-ink p-6 text-home-surface"
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-home-accent text-home-surface">
        <Sparkles className="size-5" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-1.5">
        <h2 id="creator-cta-title" className="text-balance text-2xl font-extrabold leading-tight tracking-tight">
          Tem conteúdo para compartilhar?
        </h2>
        <p className="text-pretty text-sm leading-relaxed opacity-80">
          Crie sua conta de criador(a), monte seu perfil e comece a receber de quem acompanha o seu trabalho.
        </p>
      </div>
      <button
        type="button"
        onClick={onStart}
        className="h-12 rounded-full bg-home-accent px-6 text-base font-bold text-home-surface"
      >
        Criar conta de criador(a)
      </button>
    </section>
  )
}
