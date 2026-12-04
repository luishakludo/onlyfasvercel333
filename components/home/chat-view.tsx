"use client"

import { Lock, MessageCircle } from "lucide-react"

type ChatViewProps = {
  loggedIn: boolean
  onLogin: () => void
  onSignup: () => void
  onExplore: () => void
}

export function ChatView({ loggedIn, onLogin, onSignup, onExplore }: ChatViewProps) {
  return (
    <section
      aria-labelledby="chat-title"
      className="flex flex-col items-center gap-5 rounded-3xl bg-home-surface px-6 py-12 text-center shadow-sm"
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-home-accent/15 text-home-accent">
        {loggedIn ? <MessageCircle className="size-7" aria-hidden="true" /> : <Lock className="size-7" aria-hidden="true" />}
      </span>

      <div className="flex flex-col gap-1.5">
        <h2 id="chat-title" className="text-balance text-2xl font-extrabold tracking-tight">
          {loggedIn ? "Nenhuma conversa ainda" : "Entre para conversar"}
        </h2>
        <p className="mx-auto max-w-xs text-pretty text-sm leading-relaxed text-home-muted">
          {loggedIn
            ? "Assine um criador para abrir uma conversa e receber mensagens exclusivas."
            : "Crie sua conta ou entre para trocar mensagens com os criadores que você acompanha."}
        </p>
      </div>

      {loggedIn ? (
        <button
          type="button"
          onClick={onExplore}
          className="h-12 rounded-full bg-home-accent px-6 text-base font-bold text-home-surface"
        >
          Explorar criadores
        </button>
      ) : (
        <div className="flex w-full max-w-xs flex-col gap-2">
          <button
            type="button"
            onClick={onSignup}
            className="h-12 rounded-full bg-home-accent text-base font-bold text-home-surface"
          >
            Criar conta
          </button>
          <button type="button" onClick={onLogin} className="h-12 rounded-full text-base font-semibold text-home-ink">
            Já tenho conta
          </button>
        </div>
      )}
    </section>
  )
}
