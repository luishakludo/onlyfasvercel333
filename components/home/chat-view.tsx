import { MessageCircle } from "lucide-react"

type ChatViewProps = {
  loggedIn: boolean
  onLogin: () => void
  onSignup: () => void
}

export function ChatView({ loggedIn, onLogin, onSignup }: ChatViewProps) {
  return (
    <section aria-labelledby="chat-title" className="flex flex-col gap-4">
      <h1 id="chat-title" className="px-1 font-display text-3xl font-extrabold">
        Chat
      </h1>
      <div className="clay-panel flex flex-col items-center gap-4 px-6 py-10 text-center">
        <span className="clay-well grid size-16 place-items-center rounded-full text-home-accent">
          <MessageCircle className="size-8" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-bold">
            {loggedIn ? "Nenhuma conversa ainda" : "Entre para conversar"}
          </h2>
          <p className="max-w-xs text-[15px] leading-relaxed text-pretty text-home-muted">
            {loggedIn
              ? "Quando você assinar um criador, as conversas aparecem aqui."
              : "Com uma conta você conversa com os criadores e guarda o histórico."}
          </p>
        </div>
        {!loggedIn && (
          <div className="flex gap-2">
            <button type="button" onClick={onLogin} className="clay-key h-11 px-5 text-sm font-semibold">
              Entrar
            </button>
            <button type="button" onClick={onSignup} className="clay-orange h-11 px-5 text-sm font-bold">
              Criar conta
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
