"use client"

import Image from "next/image"
import { useEffect, useRef } from "react"
import { X } from "lucide-react"
import type { ExitChatConfig } from "@/lib/members/types"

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
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]" onClick={onDecline}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exit-invite-title"
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-white p-6 text-center shadow-2xl"
      >
        <button type="button" onClick={onDecline} aria-label="Close" className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-100">
          <X className="size-5" aria-hidden="true" />
        </button>

        <div className="relative mx-auto size-24 overflow-hidden rounded-full bg-[#f0008c]/15 ring-4 ring-[#f0008c]/25">
          {config.botAvatar ? (
            <Image src={config.botAvatar} alt={config.botName} fill sizes="96px" className="object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center text-3xl font-black text-[#f0008c]">{config.botName.slice(0, 1).toUpperCase()}</span>
          )}
          <span className="absolute bottom-1 right-1 size-4 rounded-full border-2 border-white bg-emerald-500" aria-hidden="true" />
        </div>

        <p className="mt-3 text-sm font-bold text-neutral-500">{config.botName}</p>
        <h2 id="exit-invite-title" className="mt-1 text-balance text-2xl font-black leading-tight text-neutral-900">
          {config.inviteTitle}
        </h2>
        <p className="mt-2 text-pretty text-[15px] leading-relaxed text-neutral-600">{config.inviteText}</p>

        <button
          ref={accept}
          type="button"
          onClick={onAccept}
          className="mt-5 min-h-12 w-full rounded-2xl bg-[#f0008c] px-4 text-base font-extrabold text-white shadow-[0_8px_20px_rgba(240,0,140,0.3)] transition hover:brightness-110"
        >
          {config.inviteAccept}
        </button>
        <button type="button" onClick={onDecline} className="mt-2 min-h-11 w-full rounded-2xl px-4 text-sm font-semibold text-neutral-500 transition hover:bg-neutral-100">
          {config.inviteDecline}
        </button>
      </div>
    </div>
  )
}
