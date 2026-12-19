"use client"

import { Crown, Flame, MessageCircle, Rows3, UserRound, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export type HomeTab = "feed" | "trending" | "subs" | "chat" | "account"

const ITEMS: { id: HomeTab; label: string; icon: LucideIcon }[] = [
  { id: "feed", label: "Feed", icon: Rows3 },
  { id: "trending", label: "Em alta", icon: Flame },
  { id: "subs", label: "Acessos", icon: Crown },
  { id: "chat", label: "Chat", icon: MessageCircle },
  { id: "account", label: "Conta", icon: UserRound },
]

type BottomNavProps = {
  tab: HomeTab
  onChange: (tab: HomeTab) => void
}

export function BottomNav({ tab, onChange }: BottomNavProps) {
  const activeIndex = ITEMS.findIndex((item) => item.id === tab)

  return (
    <nav
      aria-label="Navegação principal"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <ul className="clay-panel home-pop pointer-events-auto relative mx-auto grid max-w-[23rem] grid-cols-5 gap-1 rounded-full p-1.5">
        <li
          aria-hidden="true"
          className="clay-orange home-pill pointer-events-none absolute top-1.5 left-1.5 h-11 w-[calc((100%-1.75rem)/5)]"
          style={{ transform: `translateX(calc(${activeIndex} * (100% + 0.25rem)))` }}
        />
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const active = tab === id
          return (
            <li key={id} className="relative">
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 w-full flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] font-semibold leading-none transition-colors duration-300",
                  active ? "text-primary-foreground" : "text-home-muted hover:text-home-ink",
                )}
              >
                <Icon className="size-[17px]" strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
                <span>{label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
