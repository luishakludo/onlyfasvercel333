"use client"

import { Flame, MessageCircle, Rows3, UserRound, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export type HomeTab = "feed" | "trending" | "chat" | "account"

const ITEMS: { id: HomeTab; label: string; icon: LucideIcon }[] = [
  { id: "feed", label: "Feed", icon: Rows3 },
  { id: "trending", label: "Em alta", icon: Flame },
  { id: "chat", label: "Chat", icon: MessageCircle },
  { id: "account", label: "Conta", icon: UserRound },
]

type BottomNavProps = {
  tab: HomeTab
  onChange: (tab: HomeTab) => void
}

export function BottomNav({ tab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <ul className="clay-panel mx-auto grid max-w-md grid-cols-4 gap-1.5 rounded-full p-2">
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const active = tab === id
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 w-full flex-col items-center justify-center gap-1 rounded-full text-[13px] font-semibold",
                  active ? "clay-orange" : "text-home-muted transition-colors hover:text-home-ink",
                )}
              >
                <Icon className="size-[22px]" strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
                <span>{label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
