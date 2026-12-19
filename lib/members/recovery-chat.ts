/**
 * Roteiro da conversa de recuperação. A modelo fala primeiro, quebra o gelo, descobre por que a pessoa
 * ia embora (preço, não viu nada, dúvida, desconfiança) e conduz para a oferta certa.
 * O visitante escreve livremente; as intenções são reconhecidas por palavras-chave.
 */

export type DealKey = "exit" | "basic"

export type Deal = { old: string; now: string; percent: number }

export type RecoveryContext = {
  botName: string
  deals: Record<DealKey, Deal>
  /** Imagens usadas como prévia. */
  previews: string[]
}

export type BotMessage =
  | { kind: "text"; text: string }
  | { kind: "image"; src: string; caption?: string }
  | { kind: "offer"; deal: DealKey }

export type Stage = "mood" | "name" | "reason" | "previewAsk" | "couponAsk" | "couponCta" | "basicCta" | "end"

export type RecoveryState = { stage: Stage; name: string; tries: number }

export type RecoveryTurn = { state: RecoveryState; bot: BotMessage[] }

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()

const hasAny = (text: string, patterns: RegExp[]) => patterns.some((pattern) => pattern.test(text))

const YES = [/\b(yes|yeah|yep|yup|yea|ye|sure|ok|okay|please|pls|sim|why not|go ahead|do it|lets go|let s go|show me|unlock|i do|i want|want it|sounds good|deal)\b/]
const NO = [/\b(no|nope|nah|not|dont|never|nao|stop|pass|later|nothing)\b/]

const PRICE = [/\b(expensive|price|prices|cost|costs|money|cheap|cheaper|afford|broke|pay|too much|dollars?|coupon|discount|deal|lower|less)\b/, /\$/]
const TRUST = [/\b(scam|fake|safe|secure|legit|trust|fraud|real|card|stripe|charge|charged|hack)\b/]
const PREVIEW = [
  /\b(preview|sample|proof|teaser|see more|see what|pics|photos?|videos?|content|inside|include|included)\b/,
  /\b(didn?t see|dont see|not see|cant see|never saw|no idea|know what|what do i get|what is in|what s in|whats in|show)\b/,
]
const UNSURE = [/\b(not sure|unsure|maybe|think|thinking|idk|dont know|don t know|undecided|hesitat|dunno)\b/]
const UNINTERESTED = [/\b(not interested|no interest|uninterested|boring|not for me|nope|no thanks|no thank you)\b/]

type Intent = "price" | "trust" | "preview" | "unsure" | "uninterested" | "other"

function classify(raw: string): Intent {
  const text = normalize(raw).replace(/['’]/g, " ")
  if (hasAny(text, UNINTERESTED)) return "uninterested"
  if (hasAny(text, PRICE)) return "price"
  if (hasAny(text, TRUST)) return "trust"
  if (hasAny(text, PREVIEW)) return "preview"
  if (hasAny(text, UNSURE)) return "unsure"
  return "other"
}

function isYes(raw: string) {
  const text = normalize(raw).replace(/['’]/g, " ")
  return hasAny(text, YES) && !hasAny(text, [/\b(not|dont|never|nope|nah|no)\b/])
}

function isNo(raw: string) {
  const text = normalize(raw).replace(/['’]/g, " ")
  return hasAny(text, NO) && !hasAny(text, [/\b(yes|yeah|sure|ok|okay)\b/])
}

const NOT_NAMES = new Set(["yes", "no", "ok", "okay", "idk", "hi", "hey", "hello", "lol", "why", "what", "good", "fine", "nothing", "none", "nope", "sure", "the", "and", "you", "not", "just"])

function extractName(raw: string) {
  const cleaned = raw.replace(/[^\p{L}\s'-]/gu, " ").replace(/\s+/g, " ").trim()
  const stated = cleaned.match(/(?:my name is|name is|i am|i'm|im|it's|its|call me|they call me|this is)\s+([\p{L}'-]+)/iu)?.[1]
  const words = cleaned.split(" ")
  const candidate = stated ?? (words.length <= 2 ? words[0] : "")
  if (!candidate || candidate.length < 2 || candidate.length > 20 || NOT_NAMES.has(candidate.toLowerCase())) return ""
  return candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase()
}

const text = (value: string): BotMessage => ({ kind: "text", text: value })
const offer = (deal: DealKey): BotMessage => ({ kind: "offer", deal })

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name

function withName(name: string, value: string) {
  return value.replace("{name}", name ? `, ${name}` : "")
}

export function startChat(context: RecoveryContext): RecoveryTurn {
  void context
  return {
    state: { stage: "mood", name: "", tries: 0 },
    bot: [text("Heyy, glad you stopped to talk to me 😊"), text("how are you doing today?")],
  }
}

function previewBranch(state: RecoveryState, context: RecoveryContext): RecoveryTurn {
  const images = context.previews.slice(0, 2)
  const bot: BotMessage[] = [
    text("That makes total sense, it's hard to decide without seeing anything 🙈"),
    text("let me show you a little something..."),
    ...images.map<BotMessage>((src, index) => ({ kind: "image", src, caption: index === 0 ? "just a little taste 🔥" : undefined })),
    text("and honestly that's like 5% of what's inside"),
    text("do you want to see more?"),
  ]
  return { state: { ...state, stage: "previewAsk" }, bot }
}

function couponBranch(state: RecoveryState): RecoveryTurn {
  return {
    state: { ...state, stage: "couponAsk" },
    bot: [
      text(withName(state.name, "Ahh I totally get it{name} 🥺")),
      text("money gets tight sometimes, no stress"),
      text("you know what? I like you, so let me do something special"),
      text("I can make a coupon just for you, but only while we're chatting. Want me to?"),
    ],
  }
}

function revealCoupon(state: RecoveryState, intro: BotMessage[]): RecoveryTurn {
  return {
    state: { ...state, stage: "couponCta" },
    bot: [...intro, offer("exit"), text(withName(state.name, "that's the lowest price you'll ever see here{name}. Want me to unlock it for you?"))],
  }
}

function farewell(state: RecoveryState): RecoveryTurn {
  return {
    state: { ...state, stage: "end", tries: 0 },
    bot: [
      text(withName(state.name, "No worries{name} 🥺")),
      text("I'll keep your coupon saved for a few more minutes, so come back whenever you want, okay?"),
      text("talk soon 😘"),
    ],
  }
}

function askAgain(state: RecoveryState, lines: BotMessage[]): RecoveryTurn {
  return { state: { ...state, stage: "reason", tries: state.tries + 1 }, bot: lines }
}

function handleReason(state: RecoveryState, input: string, context: RecoveryContext): RecoveryTurn {
  const intent = classify(input)

  if (intent === "price") return couponBranch(state)
  if (intent === "preview") return previewBranch(state, context)

  if (intent === "trust") {
    return askAgain(state, [
      text("good question, and I'm glad you asked 🙈"),
      text("payments go through Stripe, the same system huge stores use, so it's super secure 🔒"),
      text("do you want to see a little preview first, or should I make you a discount coupon?"),
    ])
  }

  if (intent === "unsure") {
    if (state.tries >= 2) return previewBranch(state, context)
    return askAgain(state, [
      text("take your time, no pressure at all ✨"),
      text("is it more that you wanted to see what's inside first, or is the price making you hesitate?"),
    ])
  }

  if (intent === "uninterested") {
    if (state.tries >= 1) return farewell(state)
    return askAgain(state, [
      text("aww okay 🥺"),
      text("can I ask what you were hoping to find? maybe I can help you find it"),
    ])
  }

  if (state.tries >= 2) return previewBranch(state, context)
  return askAgain(state, [
    text("hmm, I think I get it 🙈"),
    text("is it more about the price, or you just wanted to see a little more before deciding?"),
  ])
}

/** Decide a próxima fala da modelo a partir do que o visitante escreveu. */
export function advanceChat(state: RecoveryState, input: string, context: RecoveryContext): RecoveryTurn {
  switch (state.stage) {
    case "mood": {
      const mood = normalize(input)
      const bad = hasAny(mood, [/\b(bad|sad|tired|stress|stressed|awful|terrible|meh|not good|not great|rough|depressed|sick)\b/])
      const good = hasAny(mood, [/\b(good|great|fine|well|awesome|amazing|happy|nice|better|ok|okay|alright|cool|excellent)\b/])
      const askedBack = /\?|\b(you|u|and u|wbu|hbu)\b/.test(mood)
      const opener = bad
        ? [text("aww, I'm sorry to hear that 🥺"), text("hope I can cheer you up a little while we talk")]
        : good
          ? [text("yay, love to hear that 😊")]
          : askedBack
            ? [text("I'm great now that you're here hehe 🙈")]
            : [text("hehe nice 😊")]
      return {
        state: { ...state, stage: "name" },
        bot: [...opener, text(`I'm ${firstName(context.botName)}, by the way. what's your name?`)],
      }
    }

    case "name": {
      const name = extractName(input)
      return {
        state: { stage: "reason", name, tries: 0 },
        bot: [
          text(name ? `nice to meet you, ${name} 😍` : "nice to meet you 😍"),
          text("can I be honest with you?"),
          text("I saw you were about to leave my page and I got a little sad 🥺"),
          text("did something not feel right? tell me what happened, I really want to know"),
        ],
      }
    }

    case "reason":
      return handleReason(state, input, context)

    case "previewAsk": {
      if (isNo(input) && classify(input) !== "price") {
        return askAgain(state, [text("okay, no pressure 🥺"), text("what would make you feel more sure? is it the price?")])
      }
      return revealCoupon(state, [text("okay, you convinced me hehe 😏"), text("the full VIP album has everything unlocked, and since you stayed to chat I'll give you a coupon 🎟️")])
    }

    case "couponAsk": {
      if (isNo(input)) {
        return revealCoupon(state, [text("just take a look, it costs nothing 🙈"), text("I'll leave it right here and you decide:")])
      }
      return revealCoupon(state, [text("okay okay, here it is 🎟️")])
    }

    case "couponCta": {
      const intent = classify(input)
      if (isYes(input)) {
        return {
          state,
          bot: [text("yay!! 😍"), text("just tap the button below and it's all yours"), offer("exit")],
        }
      }
      if (intent === "price" || isNo(input)) {
        return {
          state: { ...state, stage: "basicCta" },
          bot: [
            text("hmm okay 🥺"),
            text("what if we do something smaller? the Basic package, a few selected photos, for even less:"),
            offer("basic"),
            text("does that work better for you?"),
          ],
        }
      }
      return {
        state,
        bot: [
          text("it has all my albums: private photos and videos I don't post anywhere else, plus new content every day 🔥"),
          text("want me to unlock it for you?"),
        ],
      }
    }

    case "basicCta": {
      if (isYes(input)) {
        return { state, bot: [text("perfect 😍"), text("just tap the button below to get it"), offer("basic")] }
      }
      if (isNo(input)) return farewell(state)
      return { state, bot: [text("just tap the button if you want it 😘"), offer("basic")] }
    }

    case "end": {
      if (state.tries >= 2) return { state, bot: [text("😘")] }
      return {
        state: { ...state, tries: state.tries + 1 },
        bot: [text("I'm still here 😊"), text("your coupon is still valid, just tap it:"), offer("exit")],
      }
    }
  }
}
