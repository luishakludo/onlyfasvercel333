"use client"

import Image from "next/image"
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { Check, CheckCheck, ChevronLeft, SendHorizontal } from "lucide-react"
import { MediaView } from "@/components/page/media-view"
import {
  advanceChat,
  BETWEEN_MESSAGES,
  needsHelp,
  readingDelay,
  startChat,
  typingTime,
  type BotMessage,
  type DealKey,
  type RecoveryContext,
  type RecoveryState,
  type RecoveryTurn,
  type ReplyHint,
  type ReplyOption,
} from "@/lib/members/recovery-chat"
import { classifyReply, isEnglish, isRtl, translateAll } from "@/lib/members/recovery-i18n"
import type { ExitChatConfig } from "@/lib/members/types"
import { useTranslated } from "@/lib/members/use-translated"
import { inprivFontClass } from "./chat-fonts"

/** Botão de resposta: `label` é o texto traduzido na tela e `english` é o que o motor entende. */
type ShownOption = ReplyOption & { english: string }

type Line = { key: string; from: "bot" | "user"; time: string; read: boolean; message: BotMessage }

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

const nowLabel = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })

const MAX_OPTIONS = 3

const DEAL_COPY: Record<DealKey, { title: string; button: string }> = {
  exit: { title: "Full VIP album, everything unlocked", button: "Unlock with my coupon" },
  basic: { title: "Basic package, selected photos", button: "Get the Basic package" },
}

const INTERFACE_TEXTS = [
  "Close chat",
  "Today",
  "typing...",
  "online",
  "Message",
  "Send",
  "Typing",
  "OFF",
  "Quick replies",
  ...Object.values(DEAL_COPY).flatMap((copy) => [copy.title, copy.button]),
]

type ExitChatProps = {
  config: ExitChatConfig
  deals: RecoveryContext["deals"]
  previews: string[]
  onClose: () => void
  onOffer: (deal: DealKey) => void
}

export function ExitChat({ config, deals, previews, onClose, onOffer }: ExitChatProps) {
  const [lines, setLines] = useState<Line[]>([])
  const [typing, setTyping] = useState(false)
  const [busy, setBusy] = useState(true)
  const [draft, setDraft] = useState("")
  const [options, setOptions] = useState<ShownOption[]>([])
  const stateRef = useRef<RecoveryState | null>(null)
  const lastBotRef = useRef("")
  const counter = useRef(0)
  const runId = useRef(0)
  const scroller = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  const { lang, tr } = useTranslated([...INTERFACE_TEXTS, config.placeholder])
  const rtl = isRtl(lang)

  const context = useMemo<RecoveryContext>(() => ({ botName: config.botName, deals, previews }), [config.botName, deals, previews])

  /** Traduz tudo o que a modelo vai dizer neste turno de uma só vez. */
  const translateTurn = useCallback(
    async (turn: RecoveryTurn) => {
      if (isEnglish(lang)) return { bot: turn.bot, options: (turn.options ?? []).map((option) => ({ ...option, english: option.label })) }
      const texts: string[] = []
      for (const message of turn.bot) {
        if (message.kind === "text") texts.push(message.text)
        if (message.kind === "image" && message.caption) texts.push(message.caption)
      }
      for (const option of turn.options ?? []) texts.push(option.label)
      const translated = await translateAll(texts, lang)
      let cursor = 0
      const bot = turn.bot.map<BotMessage>((message) => {
        if (message.kind === "text") return { kind: "text", text: translated[cursor++] }
        if (message.kind === "image" && message.caption) return { ...message, caption: translated[cursor++] }
        return message
      })
      const translatedOptions = (turn.options ?? []).map((option) => ({ ...option, english: option.label, label: translated[cursor++] }))
      return { bot, options: translatedOptions }
    },
    [lang],
  )

  const playBot = useCallback(
    async (turn: RecoveryTurn, id: number, userText = "") => {
      stateRef.current = turn.state
      setBusy(true)
      setOptions([])
      const englishTexts = turn.bot.flatMap((message) => (message.kind === "text" ? [message.text] : []))
      if (englishTexts.length > 0) lastBotRef.current = englishTexts.slice(-2).join(" ")

      // A tradução roda enquanto ela "lê" a mensagem, então não atrasa a conversa.
      const translating = translateTurn(turn)
      const reading = userText ? readingDelay(userText) : 1500
      await wait(Math.min(700, reading))
      if (runId.current !== id) return
      setLines((current) => current.map((line) => (line.read ? line : { ...line, read: true })))
      await wait(Math.max(0, reading - 700))
      const { bot, options: nextOptions } = await translating
      for (const [index, message] of bot.entries()) {
        if (runId.current !== id) return
        if (index > 0) await wait(BETWEEN_MESSAGES)
        if (runId.current !== id) return
        setTyping(true)
        await wait(typingTime(message))
        if (runId.current !== id) return
        setTyping(false)
        setLines((current) => [...current, { key: `l${(counter.current += 1)}`, from: "bot", time: nowLabel(), read: true, message }])
      }
      setOptions(nextOptions.slice(0, MAX_OPTIONS))
      setBusy(false)
    },
    [translateTurn],
  )

  useEffect(() => {
    runId.current += 1
    const id = runId.current
    void playBot(startChat(context), id)
    return () => {
      runId.current += 1
    }
  }, [context, playBot])

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })
  }, [lines, typing, options])

  useEffect(() => {
    if (!busy) input.current?.focus({ preventScroll: true })
  }, [busy])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onClose])

  /** Envia a fala do visitante; `english` e `hint` vêm de um botão, senão a leitura é feita aqui. */
  const send = useCallback(
    async (shown: string, option?: { english: string; hint: ReplyHint }) => {
      const state = stateRef.current
      if (!shown || !state || busy) return
      const id = runId.current
      setBusy(true)
      setOptions([])
      setDraft("")
      setLines((current) => [
        ...current,
        { key: `l${(counter.current += 1)}`, from: "user", time: nowLabel(), read: false, message: { kind: "text", text: shown } },
      ])

      let hint = option?.hint
      if (!hint && (!isEnglish(lang) || needsHelp(shown) || shown.split(/\s+/).length > 5)) {
        hint = (await classifyReply(shown, lastBotRef.current, lang)) ?? undefined
      }
      if (runId.current !== id) return
      void playBot(advanceChat(state, option?.english ?? shown, context, hint), id, shown)
    },
    [busy, context, lang, playBot],
  )

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void send(draft.trim())
  }

  const placeholder = config.placeholder === "Type a message..." ? tr("Message") : tr(config.placeholder)

  return (
    <div
      dir={rtl ? "rtl" : "ltr"}
      className={`${inprivFontClass} fixed inset-0 z-[70] flex justify-center bg-black/50 font-panel sm:items-center sm:p-4 sm:backdrop-blur-sm`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={config.botName}
        className="home-canvas flex h-dvh w-full flex-col overflow-hidden text-home-ink [background-attachment:scroll] sm:h-[44rem] sm:max-h-full sm:max-w-[26rem] sm:rounded-[2rem] sm:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.5)]"
      >
        <header className="flex items-center gap-1.5 border-b border-[rgba(232,190,150,0.45)] bg-[#fffaf4]/95 px-2 py-2.5 backdrop-blur">
          <button
            type="button"
            onClick={onClose}
            aria-label={tr("Close chat")}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-home-ink transition active:scale-95 active:bg-[#f8eddf]"
          >
            <ChevronLeft className="size-6 rtl:rotate-180" aria-hidden="true" />
          </button>
          <div className="relative size-11 shrink-0 overflow-hidden rounded-full bg-[#f8eddf] ring-2 ring-white">
            {config.botAvatar ? (
              <Image src={config.botAvatar} alt="" fill sizes="44px" className="object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center font-display text-base font-extrabold text-home-accent-deep">
                {config.botName.slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 px-1">
            <p className="truncate font-display text-[17px] font-bold leading-tight">{config.botName}</p>
            <p className={`text-[13px] leading-tight ${typing ? "font-semibold text-home-accent-deep" : "text-home-muted"}`}>
              {typing ? tr("typing...") : tr("online")}
            </p>
          </div>
        </header>

        <div ref={scroller} role="log" aria-live="polite" className="flex flex-1 flex-col overflow-y-auto px-3 py-4">
          <p className="mx-auto mb-3 rounded-full bg-[#f8eddf] px-3 py-1 text-xs font-semibold text-home-muted">{tr("Today")}</p>
          {lines.map((line, index) => (
            <Bubble
              key={line.key}
              line={line}
              first={lines[index - 1]?.from !== line.from}
              deals={deals}
              cover={previews[0]}
              tr={tr}
              onOffer={onOffer}
            />
          ))}
          {typing && (
            <div
              className="mt-3 flex w-fit shrink-0 items-center gap-1 rounded-2xl rounded-ss-md border border-[rgba(232,190,150,0.4)] bg-white px-4 py-3.5 shadow-sm"
              aria-label={tr("Typing")}
            >
              {[0, 1, 2].map((dot) => (
                <span key={dot} className="size-2 animate-bounce rounded-full bg-home-muted/60" style={{ animationDelay: `${dot * 140}ms` }} />
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-[rgba(232,190,150,0.45)] bg-[#fffaf4]/95">
          {options.length > 0 && !busy && (
            <div role="group" aria-label={tr("Quick replies")} className="flex flex-wrap gap-2 px-3 pt-3">
              {options.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => void send(option.label, { english: option.english, hint: option.hint })}
                  className="min-h-10 rounded-full border border-home-accent/60 bg-white px-4 py-2 text-left text-[15px] leading-tight font-semibold text-home-accent-deep transition active:scale-95 active:bg-[#f8eddf]"
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
          <form onSubmit={submit} className="flex items-center gap-2 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <input
              ref={input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={placeholder}
              maxLength={200}
              autoComplete="off"
              aria-label={tr("Message")}
              className="h-12 min-w-0 flex-1 rounded-full border border-[rgba(232,190,150,0.55)] bg-white px-5 text-base text-home-ink outline-none placeholder:text-home-muted/70 focus-visible:border-home-accent focus-visible:ring-2 focus-visible:ring-home-accent/30"
            />
            <button
              type="submit"
              aria-label={tr("Send")}
              disabled={!draft.trim() || busy}
              className="clay-orange flex size-12 shrink-0 items-center justify-center transition disabled:opacity-45"
            >
              <SendHorizontal className="size-5 rtl:-scale-x-100" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

function Meta({ line }: { line: Line }) {
  return (
    <span className="flex shrink-0 translate-y-0.5 items-center gap-1 self-end text-[11px] leading-none text-home-muted">
      {line.time}
      {line.from === "user" &&
        (line.read ? (
          <CheckCheck className="size-3.5 text-home-verified" aria-label="Read" />
        ) : (
          <Check className="size-3.5" aria-label="Sent" />
        ))}
    </span>
  )
}

function Bubble({
  line,
  first,
  deals,
  cover,
  tr,
  onOffer,
}: {
  line: Line
  first: boolean
  deals: RecoveryContext["deals"]
  cover?: string
  tr: (text: string) => string
  onOffer: (deal: DealKey) => void
}) {
  const { message } = line
  const mine = line.from === "user"
  const spacing = first ? "mt-3" : "mt-1"
  const side = mine ? "ml-auto" : "mr-auto"
  const corner = first ? (mine ? "rounded-tr-md" : "rounded-tl-md") : ""

  if (message.kind === "offer") {
    return <OfferCard deal={message.deal} deals={deals} cover={cover} spacing={spacing} tr={tr} onOffer={onOffer} />
  }

  if (message.kind === "image") {
    return (
      <div className={`${spacing} ${side} w-[72%] shrink-0 overflow-hidden rounded-2xl ${corner} border border-[rgba(232,190,150,0.4)] bg-white p-1 shadow-sm`}>
        <MediaView src={message.src} alt="" width={320} height={320} className="aspect-[4/5] w-full rounded-xl object-cover" />
        <div className="flex items-end justify-between gap-2 px-2 pt-1.5 pb-1">
          <span className="text-[15px] leading-snug">{message.caption}</span>
          <Meta line={line} />
        </div>
      </div>
    )
  }

  return (
    <div
      className={`${spacing} ${side} flex max-w-[82%] shrink-0 items-end gap-2 rounded-2xl ${corner} px-3.5 py-2 text-[15px] leading-snug ${
        mine ? "clay-orange" : "border border-[rgba(232,190,150,0.4)] bg-white shadow-sm"
      }`}
    >
      <span className="min-w-0 break-words">{message.text}</span>
      <Meta line={line} />
    </div>
  )
}

function OfferCard({
  deal,
  deals,
  cover,
  spacing,
  tr,
  onOffer,
}: {
  deal: DealKey
  deals: RecoveryContext["deals"]
  cover?: string
  spacing: string
  tr: (text: string) => string
  onOffer: (deal: DealKey) => void
}) {
  const data = deals[deal]
  const copy = DEAL_COPY[deal]
  return (
    <div className={`${spacing} clay-panel mr-auto w-[86%] shrink-0 overflow-hidden`}>
      {cover && deal === "exit" && (
        <div className="relative">
          <MediaView src={cover} alt="" width={320} height={160} className="h-32 w-full object-cover" />
          {data.percent > 0 && (
            <span className="clay-orange absolute top-2 left-2 px-3 py-1 text-xs font-extrabold tracking-wide">
              {data.percent}% {tr("OFF")}
            </span>
          )}
        </div>
      )}
      <div className="flex flex-col gap-2 p-3.5">
        <p className="font-display text-[17px] leading-tight font-bold text-balance">{tr(copy.title)}</p>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-3xl font-extrabold text-home-accent-deep">{data.now}</span>
          {data.old && <span className="text-sm text-home-muted line-through">{data.old}</span>}
        </div>
        <button type="button" onClick={() => onOffer(deal)} className="clay-orange mt-1 h-12 w-full text-[15px] font-bold">
          {tr(copy.button)}
        </button>
      </div>
    </div>
  )
}
