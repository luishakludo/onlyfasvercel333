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
      <ul className="clay-panel mx-auto grid max-w-md grid-cols-4 gap-1.5 rounded-[2rem] p-2">
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const active = tab === id
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-16 w-full flex-col items-center justify-center gap-1 rounded-[1.5rem] text-[13px] font-semibold transition-colors",
                  active ? "clay-well text-home-accent-deep" : "text-home-muted hover:text-home-ink",
                )}
              >
                <Icon className={cn("size-[22px]", active && "text-home-accent")} strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
                <span>{label}</span>
                {active && <span aria-hidden="true" className="clay-led absolute bottom-1 h-1 w-5 rounded-full" />}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
