"use client"

import { Lock } from "lucide-react"
import { getInitials, type Account } from "@/lib/home/session"

type HomeHeaderProps = {
  account: Account | null
  ready: boolean
  onOpenAccount: () => void
  onLogin: () => void
  onSignup: () => void
}

export function HomeHeader({ account, ready, onOpenAccount, onLogin, onSignup }: HomeHeaderProps) {
  return (
    <header className="sticky top-0 z-30 px-4 pt-3">
      <div className="clay-panel mx-auto flex max-w-xl items-center justify-between gap-2 rounded-[1.75rem] px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="clay-orange grid size-10 place-items-center rounded-[0.9rem]">
            <Lock className="size-5" strokeWidth={2.5} aria-hidden="true" />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight">In Priv</span>
        </div>

        <div className="flex min-h-11 items-center gap-2">
          {ready && account && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="clay-key flex h-11 max-w-40 items-center gap-2 pr-4 pl-1.5 text-sm font-semibold"
              aria-label={`Abrir conta de @${account.username}`}
            >
              <span className="clay-orange grid size-8 shrink-0 place-items-center text-xs font-extrabold">
                {getInitials(account.username)}
              </span>
              <span className="truncate">@{account.username}</span>
            </button>
          )}
          {ready && !account && (
            <>
              <button
                type="button"
                onClick={onLogin}
                className="clay-key h-11 px-4 text-sm font-semibold whitespace-nowrap"
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={onSignup}
                className="clay-orange h-11 px-4 text-sm font-bold whitespace-nowrap"
              >
                Criar conta
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
