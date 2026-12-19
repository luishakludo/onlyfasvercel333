"use client"

import Image from "next/image"
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react"
import { Send, X } from "lucide-react"
import { advanceChat, startChat, type ChatState, type ChatTurn } from "@/lib/members/chat-engine"
import type { ChatMessage, ChatReply, ExitChatConfig } from "@/lib/members/types"

type Line = { key: string; from: "bot" | "user"; message: ChatMessage }

const TYPING_MS = 650

function safeUrl(url: string) {
  if (url.startsWith("/") && !url.startsWith("//")) return url
  try {
    const parsed = new URL(url)
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : ""
  } catch {
    return ""
  }
}

type ExitChatProps = {
  config: ExitChatConfig
  onClose: () => void
  /** Chamado quando a oferta do chat não tem link próprio. */
  onOfferWithoutLink?: () => void
}

export function ExitChat({ config, onClose, onOfferWithoutLink }: ExitChatProps) {
  const [lines, setLines] = useState<Line[]>([])
  const [replies, setReplies] = useState<ChatReply[]>([])
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState("")
  const stateRef = useRef<ChatState | null>(null)
  const counter = useRef(0)
  const runId = useRef(0)
  const scroller = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  const nextKey = () => `l${(counter.current += 1)}`

  const playBot = useCallback(async (turn: ChatTurn) => {
    const id = runId.current
    stateRef.current = turn.state
    setReplies([])
    for (const message of turn.bot) {
      setTyping(true)
      await new Promise((resolve) => window.setTimeout(resolve, TYPING_MS))
      if (runId.current !== id) return
      setTyping(false)
      setLines((current) => [...current, { key: `l${(counter.current += 1)}`, from: "bot", message }])
    }
    setReplies(turn.replies)
  }, [])

  useEffect(() => {
    runId.current += 1
    void playBot(startChat(config))
    return () => {
      runId.current += 1
    }
  }, [config, playBot])

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })
  }, [lines, typing, replies])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onClose])

  const userSays = (text: string, input: { replyId?: string; text?: string }) => {
    const state = stateRef.current
    if (!state || typing) return
    setLines((current) => [
      ...current,
      { key: nextKey(), from: "user", message: { id: "u", kind: "text", text, title: "", price: "", image: "", buttonLabel: "", url: "" } },
    ])
    void playBot(advanceChat(config, state, input))
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    setDraft("")
    userSays(text, { text })
  }

  const openOffer = (url: string) => {
    const target = safeUrl(url)
    if (target) window.location.assign(target)
    else if (onOfferWithoutLink) onOfferWithoutLink()
    else onClose()
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={config.botName}
        onClick={(event) => event.stopPropagation()}
        className="flex h-[min(34rem,92dvh)] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <header className="flex items-center gap-3 border-b border-black/5 bg-white px-4 py-3">
          <div className="relative size-10 shrink-0 overflow-hidden rounded-full bg-[#f0008c]/15">
            {config.botAvatar ? (
              <Image src={config.botAvatar} alt="" fill sizes="40px" className="object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center text-sm font-black text-[#f0008c]">{config.botName.slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-neutral-900">{config.botName}</p>
            <p className="flex items-center gap-1.5 text-xs text-neutral-500">
              <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              Online
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close chat" className="flex size-9 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100">
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        <div ref={scroller} role="log" aria-live="polite" className="flex flex-1 flex-col gap-2 overflow-y-auto bg-neutral-50 px-4 py-4">
          {lines.map((line) => (
            <Bubble key={line.key} line={line} onOffer={openOffer} />
          ))}
          {typing && (
            <div className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm" aria-label="Typing">
              {[0, 1, 2].map((dot) => (
                <span key={dot} className="size-1.5 animate-bounce rounded-full bg-neutral-400" style={{ animationDelay: `${dot * 120}ms` }} />
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-black/5 bg-white px-3 pt-2 pb-3">
          {replies.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {replies.map((reply) => (
                <button
                  key={reply.id}
                  type="button"
                  onClick={() => userSays(reply.label, { replyId: reply.id })}
                  className="rounded-full border border-[#f0008c]/40 bg-white px-3.5 py-1.5 text-sm font-bold text-[#f0008c] transition hover:bg-[#f0008c] hover:text-white"
                >
                  {reply.label}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={submit} className="flex items-center gap-2">
            <input
              ref={input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={config.placeholder}
              maxLength={200}
              aria-label={config.placeholder}
              className="h-11 min-w-0 flex-1 rounded-full border border-neutral-200 bg-neutral-50 px-4 text-sm text-neutral-900 outline-none focus:border-[#f0008c]"
            />
            <button type="submit" aria-label="Send" disabled={!draft.trim()} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#f0008c] text-white transition disabled:opacity-40">
              <Send className="size-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

function Bubble({ line, onOffer }: { line: Line; onOffer: (url: string) => void }) {
  const { message } = line
  if (line.from === "user") {
    return <p className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-[#f0008c] px-3.5 py-2 text-sm leading-relaxed text-white">{message.text}</p>
  }
  if (message.kind === "offer") {
    return (
      <div className="w-full max-w-[85%] overflow-hidden rounded-2xl rounded-bl-md bg-white shadow-sm">
        {message.image && (
          <div className="relative aspect-[16/10] w-full bg-neutral-100">
            <Image src={message.image} alt="" fill sizes="(min-width: 448px) 380px, 85vw" className="object-cover" />
          </div>
        )}
        <div className="flex flex-col gap-1 p-3">
          {message.title && <p className="text-sm font-extrabold text-neutral-900">{message.title}</p>}
          {message.text && <p className="text-sm leading-relaxed text-neutral-600">{message.text}</p>}
          {message.price && <p className="text-lg font-black text-[#f0008c]">{message.price}</p>}
          <button
            type="button"
            onClick={() => onOffer(message.url)}
            className="mt-1 min-h-11 rounded-xl bg-[#f0008c] px-4 text-sm font-extrabold text-white transition hover:brightness-110"
          >
            {message.buttonLabel || "Continue"}
          </button>
        </div>
      </div>
    )
  }
  return <p className="max-w-[85%] rounded-2xl rounded-bl-md bg-white px-3.5 py-2 text-sm leading-relaxed text-neutral-800 shadow-sm">{message.text}</p>
}
