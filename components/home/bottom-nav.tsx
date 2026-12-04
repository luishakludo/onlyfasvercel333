"use client"

import { MessageCircle, Smartphone, Star, UserRound } from "lucide-react"

// "search" não aparece na barra; a busca abre pelo ícone de explorar no cabeçalho.
export type HomeTab = "feed" | "trending" | "chat" | "search" | "account"

const TABS: { value: HomeTab; label: string; icon: typeof Star }[] = [
  { value: "feed", label: "Feed", icon: Smartphone },
  { value: "trending", label: "Em alta", icon: Star },
  { value: "chat", label: "Chat", icon: MessageCircle },
  { value: "account", label: "Conta", icon: UserRound },
]

type BottomNavProps = {
  tab: HomeTab
  onChange: (tab: HomeTab) => void
}

export function BottomNav({ tab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-[calc(100%-2rem)] max-w-md items-center justify-between gap-1 rounded-full border border-home-ink/10 bg-home-surface/95 p-1.5 shadow-lg backdrop-blur"
    >
      {TABS.map(({ value, label, icon: Icon }) => {
        const active = tab === value
        return (
          <button
            key={value}
            type="button"
            onClick={() => onChange(value)}
            aria-current={active ? "page" : undefined}
            className={`flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold transition-colors ${
              active ? "bg-home-accent/15 text-home-accent" : "text-home-ink"
            }`}
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </button>
        )
      })}
    </nav>
  )
}
