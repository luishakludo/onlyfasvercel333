"use client"

import { Compass, LogOut, Sparkles, UserRound } from "lucide-react"
import type { User } from "@supabase/supabase-js"
import { getSupabaseClient } from "@/lib/supabase/client"
import { getInitials, getUserName, getUserRole } from "@/lib/home/use-home-user"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type HomeHeaderProps = {
  user: User | null
  ready: boolean
  onExplore: () => void
  onOpenAccount: () => void
  onLogin: () => void
  onSignup: () => void
}

export function HomeHeader({ user, ready, onExplore, onOpenAccount, onLogin, onSignup }: HomeHeaderProps) {
  const name = getUserName(user)
  const role = getUserRole(user)

  return (
    <header className="sticky top-0 z-30 border-b border-home-ink/10 bg-home-bg/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-xl items-center justify-between px-4">
        <span className="text-[1.75rem] font-extrabold leading-none tracking-tight">
          privacy<span className="text-home-accent">.</span>
        </span>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExplore}
            aria-label="Explorar criadores"
            className="grid size-11 place-items-center rounded-full border-2 border-home-ink text-home-ink"
          >
            <Compass className="size-5" aria-hidden="true" />
          </button>

          {!ready ? (
            <div className="size-11 rounded-full bg-home-ink/10" aria-hidden="true" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Menu da conta"
                  className="grid size-11 place-items-center rounded-full border border-home-ink/15 bg-home-surface text-sm font-bold text-home-accent"
                >
                  {getInitials(name)}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 rounded-2xl border-0 bg-home-surface p-2 text-home-ink">
                <DropdownMenuLabel className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold">{name}</span>
                  <span className="truncate text-xs font-normal text-home-muted">{user.email}</span>
                </DropdownMenuLabel>
                {role === "creator" && (
                  <div className="mx-2 mb-1 flex items-center gap-1.5 text-xs font-semibold text-home-accent">
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    Conta de criador(a)
                  </div>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer rounded-xl" onSelect={onOpenAccount}>
                  <UserRound className="size-4" aria-hidden="true" />
                  Minha conta
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer rounded-xl"
                  onSelect={() => {
                    void getSupabaseClient().auth.signOut()
                  }}
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLogin}
                className="h-11 rounded-full px-3 text-sm font-semibold text-home-ink"
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={onSignup}
                className="h-11 rounded-full bg-home-accent px-4 text-sm font-bold text-home-surface"
              >
                Criar conta
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
