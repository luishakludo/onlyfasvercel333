"use client"

import Image from "next/image"
import { useEffect, useRef } from "react"
import { X } from "lucide-react"
import type { ExitChatConfig } from "@/lib/members/types"
import { inprivFontClass } from "./chat-fonts"

type ExitInviteProps = {
  config: ExitChatConfig
  onAccept: () => void
  onDecline: () => void
}

/** Pop-up que aparece quando o visitante tenta sair e o convida a conversar com a modelo. */
export function ExitInvite({ config, onAccept, onDecline }: ExitInviteProps) {
  const accept = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    accept.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDecline()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onDecline])

  return (
    <div
      className={`${inprivFontClass} fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 font-panel backdrop-blur-[3px]`}
      onClick={onDecline}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-invite-title"
        onClick={(event) => event.stopPropagation()}
        className="clay-panel relative w-full max-w-sm p-6 text-center text-home-ink"
      >
        <button
          type="button"
          onClick={onDecline}
          aria-label="Close"
          className="absolute top-3 right-3 flex size-10 items-center justify-center rounded-full text-home-muted transition active:bg-[#f8eddf]"
        >
          <X className="size-5" aria-hidden="true" />
        </button>

        <div className="relative mx-auto size-24 overflow-hidden rounded-full bg-[#f8eddf] ring-4 ring-home-accent/30">
          {config.botAvatar ? (
            <Image src={config.botAvatar} alt={config.botName} fill sizes="96px" className="object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center font-display text-3xl font-extrabold text-home-accent-deep">
              {config.botName.slice(0, 1).toUpperCase()}
            </span>
          )}
        </div>
        <span className="absolute left-1/2 mt-[-1.1rem] ml-8 size-4 rounded-full border-2 border-white bg-emerald-500" aria-hidden="true" />

        <p className="mt-3 text-sm font-semibold text-home-muted">{config.botName}</p>
        <h2 id="exit-invite-title" className="mt-1 font-display text-2xl leading-tight font-extrabold text-balance">
          {config.inviteTitle}
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-pretty text-home-muted">{config.inviteText}</p>

        <button ref={accept} type="button" onClick={onAccept} className="clay-orange mt-5 h-12 w-full text-base font-bold">
          {config.inviteAccept}
        </button>
        <button type="button" onClick={onDecline} className="clay-key mt-2.5 h-11 w-full text-sm font-semibold text-home-muted">
          {config.inviteDecline}
        </button>
      </div>
    </div>
  )
}
