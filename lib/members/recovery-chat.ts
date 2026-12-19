/**
 * Conversa de recuperação baseada em árvore de decisão.
 *
 * O texto do motor é sempre escrito em inglês; a tradução para o idioma do navegador
 * acontece na camada de interface. A leitura do que o visitante escreveu pode vir de
 * duas fontes: regex em inglês (rápido) ou uma dica (`ReplyHint`) vinda da IA ou de um
 * botão de resposta rápida, que funciona em qualquer idioma.
 *
 * Etapa 1: quebra-gelo curto.
 * Etapa 2: descobrir por que a pessoa ia embora (preço, dúvida, desconfiança, indecisão...).
 * Etapa 3: apresentar uma possibilidade adequada, sempre deixando a decisão livre.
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

export type Objection = "price" | "info" | "trust" | "undecided" | "wrong" | "curious"

export type Intent = "irritated" | "ai" | "notInterested" | "interested" | Objection | "other"

/** Leitura já interpretada de uma resposta (vinda da IA ou de um botão). */
export type ReplyHint = {
  intent?: Intent
  answer?: "yes" | "no" | "neither"
  priceKind?: "value" | "moment" | "unclear"
  wants?: "basic" | "full" | "none"
  positive?: boolean
}

export type ReplyOption = { label: string; hint: ReplyHint }

export type Stage =
  | "greet"
  | "discover"
  | "lookingAsk"
  | "priceDetail"
  | "planCheck"
  | "planChoose"
  | "previewAsk"
  | "afterPreview"
  | "trustAsk"
  | "undecidedAsk"
  | "wrongAsk"
  | "offerAsk"
  | "offerShown"
  | "end"

export type RecoveryState = {
  stage: Stage
  opener: "hi" | "ask"
  /** Oferta sobre a qual estamos conversando agora. */
  pending: DealKey | null
  objections: Objection[]
  infoGiven: boolean
  previewSeen: boolean
  peekDeclined: boolean
  shown: DealKey[]
  declined: DealKey[]
  /** Respostas não entendidas em sequência. */
  unknown: number
  /** Total de vezes que a conversa se perdeu; evita voltar a perguntar para sempre. */
  confused: number
  turns: number
}

export type RecoveryTurn = { state: RecoveryState; bot: BotMessage[]; options?: ReplyOption[] }

/* ------------------------------------------------------------------ */
/* Ritmo das mensagens                                                 */
/* ------------------------------------------------------------------ */

/** Pausa entre uma mensagem e a seguinte do mesmo turno. */
export const BETWEEN_MESSAGES = 900

/** Tempo que ela "lê" o que o visitante mandou antes de começar a digitar. */
export function readingDelay(userText: string) {
  return Math.min(2600, 1300 + userText.length * 30)
}

/** Tempo de "digitando..." proporcional ao tamanho da mensagem. */
export function typingTime(message: BotMessage) {
  if (message.kind === "image") return 1800
  if (message.kind === "offer") return 1500
  return Math.min(3600, Math.max(1300, 600 + message.text.length * 65))
}

/* ------------------------------------------------------------------ */
/* Leitura do que o visitante escreveu                                 */
/* ------------------------------------------------------------------ */

const clean = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/\s+/g, " ")
    .trim()

const matches = (text: string, pattern: RegExp) => pattern.test(text)

const IRRITATED = /\b(annoying|annoyed|stupid|idiot|fuck\w*|shit|wtf|spam|leave me alone|go away|shut up|stop (texting|messaging|bothering|it))\b/
const ASKS_AI = /\b(bot|robot|ai|chatgpt|automated|automatic|real person|are you (a )?real|human|script)\b/
const NOT_INTERESTED = /\b(not interested|no interest|no thanks|no thank you|bye|goodbye|gtg|gotta go|not for me|never ?mind|dont want)\b/
const WANTS_TO_BUY =
  /\b(i want (it|that|the|to buy|access)|ill take|take it|ill buy|buy it|send (me )?(the )?(link|it)|the link|sign me up|how do i (buy|get|pay|join)|where do i (pay|buy)|ready to buy|lets do it|im in)\b/
const TRUST = /\b(scam|scammer|fake|safe|safely|secure|legit|legitimate|trust|fraud|rip ?off|charged|chargeback|receive|real|credit card|card|hack\w*|catfish|steal)\b/
const PRICE =
  /\b(expensive|pricey|price|prices|cost|costs|costly|cheap|cheaper|afford|broke|budget|steep|too much|too high|no money|dont have (the )?money|money|dollars?|bucks|payday|worth|overpriced)\b|\$/
const WRONG = /\b(not what|different|wrong|expected|thought it was|looking for|was hoping|other (type|kind)|isnt what)\b/
const INFO =
  /\b(whats (in|included|inside|there)|what (is|do i get|comes|else)|whats it|what does it|how (does|do)|how many|include\w*|inside|didnt see|dont see|didnt understand|dont understand|no idea|dont know what|not sure what|videos?|photos?|pics|content|details|explain|show)\b/
const CURIOUS = /\b(just (looking|browsing|curious|checking|seeing|wanted)|browsing|curious|checking it out|looking around|wanted to see|exploring)\b/
const UNDECIDED = /\b(think about it|thinking|maybe|later|not sure|unsure|dunno|idk|dont know|undecided|not yet|wait|some other time|tomorrow|not now)\b/

const YES =
  /\b(yes+|yeah|yep|yup|yea|ye|yh|sure|ok|okay|please|pls|why not|go ahead|of course|definitely|absolutely|i do|sounds good|kinda|sort of|a bit|show me|lets see|let me see|helps|helped)\b/
const NO = /\b(no+|nope|nah|nop|not really|dont|never|pass|nothing|none)\b/

const VALUE = /\b(worth|value|not worth|overpriced)\b/
const MOMENT = /\b(moment|broke|no money|dont have|cant|payday|later|budget|month|right now|not now|afford)\b/
const POSITIVE = /\b(nice|beautiful|pretty|hot|sexy|wow|love|great|amazing|good|gorgeous|cute|perfect|like)\b/
const WANTS_BASIC = /\b(basic|small|smaller|cheap|cheaper|few|less|first|lowest|simple)\b/
const WANTS_FULL = /\b(full|vip|everything|all|premium|complete|bigger|more|exclusive)\b/

type Reading = {
  text: string
  intent: Intent
  yes: boolean
  no: boolean
  priceKind: "value" | "moment" | "unclear"
  wants: "basic" | "full" | "none"
  positive: boolean
}

function regexIntent(text: string): Intent {
  if (matches(text, IRRITATED)) return "irritated"
  if (matches(text, ASKS_AI)) return "ai"
  if (matches(text, NOT_INTERESTED)) return "notInterested"
  if (matches(text, WANTS_TO_BUY)) return "interested"
  if (matches(text, TRUST)) return "trust"
  if (matches(text, PRICE)) return "price"
  if (matches(text, WRONG)) return "wrong"
  if (matches(text, INFO)) return "info"
  if (matches(text, CURIOUS)) return "curious"
  if (matches(text, UNDECIDED)) return "undecided"
  return "other"
}

function read(raw: string, hint?: ReplyHint): Reading {
  const text = clean(raw)

  if (hint) {
    return {
      text,
      intent: hint.intent ?? "other",
      yes: hint.answer === "yes",
      no: hint.answer === "no",
      priceKind: hint.priceKind ?? "unclear",
      wants: hint.wants ?? "none",
      positive: hint.positive ?? false,
    }
  }

  const hasYes = matches(text, YES)
  const hasNo = matches(text, NO)
  return {
    text,
    intent: regexIntent(text),
    yes: hasYes && !hasNo,
    no: hasNo && !hasYes,
    priceKind: matches(text, VALUE) ? "value" : matches(text, MOMENT) ? "moment" : "unclear",
    wants: matches(text, WANTS_BASIC) ? "basic" : matches(text, WANTS_FULL) ? "full" : "none",
    positive: matches(text, POSITIVE),
  }
}

/** Indica se o regex em inglês não conseguiu entender a mensagem e vale pedir ajuda à IA. */
export function needsHelp(input: string) {
  const reading = read(input)
  return reading.intent === "other" && !reading.yes && !reading.no
}

const OBJECTIONS: Intent[] = ["price", "info", "trust", "undecided", "wrong", "curious"]

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

const t = (value: string): BotMessage => ({ kind: "text", text: value })
const lines = (...values: string[]) => values.map(t)
const card = (deal: DealKey): BotMessage => ({ kind: "offer", deal })
const pick = <T>(options: T[], seed: number) => options[seed % options.length]

const unique = <T>(list: T[], item: T) => (list.includes(item) ? list : [...list, item])

/** Atualiza o estado e zera o contador de respostas não entendidas. */
const go = (state: RecoveryState, patch: Partial<RecoveryState> = {}): RecoveryState => ({ ...state, unknown: 0, ...patch })

const available = (state: RecoveryState, deal: DealKey) => !state.shown.includes(deal) && !state.declined.includes(deal)

/* ------------------------------------------------------------------ */
/* Respostas rápidas (no máximo 3 por pergunta)                        */
/* ------------------------------------------------------------------ */

const REASON_OPTIONS: ReplyOption[] = [
  { label: "The price", hint: { intent: "price" } },
  { label: "What's inside", hint: { intent: "info" } },
  { label: "Just looking around", hint: { intent: "curious" } },
]

const PRICE_KIND_OPTIONS: ReplyOption[] = [
  { label: "Not worth it for me", hint: { intent: "price", priceKind: "value" } },
  { label: "Bad timing, money-wise", hint: { intent: "price", priceKind: "moment" } },
]

const SHOW_ME_OPTIONS: ReplyOption[] = [
  { label: "Yes, show me", hint: { answer: "yes" } },
  { label: "No thanks", hint: { answer: "no" } },
]

const PLAN_CHECK_OPTIONS: ReplyOption[] = [
  { label: "Yes, I saw", hint: { answer: "yes" } },
  { label: "Not really", hint: { answer: "no" } },
]

const PLAN_CHOOSE_OPTIONS: ReplyOption[] = [
  { label: "The full album", hint: { wants: "full" } },
  { label: "The basic one", hint: { wants: "basic" } },
]

const TRUST_OPTIONS: ReplyOption[] = [
  { label: "Yes, that helps", hint: { answer: "yes" } },
  { label: "Still not sure", hint: { intent: "trust" } },
]

const AFTER_PREVIEW_OPTIONS: ReplyOption[] = [
  { label: "Love it", hint: { answer: "yes", positive: true } },
  { label: "Still too pricey", hint: { intent: "price" } },
  { label: "Not really my thing", hint: { answer: "no" } },
]

const UNDECIDED_OPTIONS: ReplyOption[] = [
  { label: "The price", hint: { intent: "price" } },
  { label: "What's inside", hint: { intent: "info" } },
  { label: "Nothing specific", hint: { answer: "no" } },
]

/* ------------------------------------------------------------------ */
/* Início                                                              */
/* ------------------------------------------------------------------ */

const DISCOVER_QUESTIONS = [
  "got curious though, did something on my page leave you unsure?",
  "were you looking for something specific, or just browsing?",
  "was something not clear on the page?",
]

export function startChat(context: RecoveryContext): RecoveryTurn {
  void context
  const openers: { opener: RecoveryState["opener"]; bot: string[] }[] = [
    { opener: "hi", bot: ["heyy, how's it going? haha"] },
    { opener: "ask", bot: ["hey, can I ask you something real quick?"] },
    { opener: "hi", bot: ["hii, saw you were just looking around :)"] },
    { opener: "hi", bot: ["hey, all good on your side?"] },
  ]
  const chosen = openers[Math.floor(Math.random() * openers.length)]
  return {
    state: {
      stage: "greet",
      opener: chosen.opener,
      pending: null,
      objections: [],
      infoGiven: false,
      previewSeen: false,
      peekDeclined: false,
      shown: [],
      declined: [],
      unknown: 0,
      confused: 0,
      turns: 0,
    },
    bot: lines(...chosen.bot),
  }
}

/* ------------------------------------------------------------------ */
/* Ofertas                                                             */
/* ------------------------------------------------------------------ */

function offerPitch(deal: DealKey, context: RecoveryContext) {
  const data = context.deals[deal]
  const instead = data.old ? ` instead of ${data.old}` : ""
  return deal === "exit"
    ? `the full album is ${data.now} right now${instead}`
    : `the basic one is ${data.now}${instead}, just a few selected photos`
}

/** Pergunta se a pessoa quer ver a opção, antes de mostrar o card. */
function askOffer(state: RecoveryState, deal: DealKey, context: RecoveryContext, lead: string[] = []): RecoveryTurn {
  const ask = pick(["wanna take a look?", "want to see it?", "wanna check it out?"], state.turns)
  return {
    state: go(state, { stage: "offerAsk", pending: deal }),
    bot: lines(...lead, offerPitch(deal, context), ask),
    options: SHOW_ME_OPTIONS,
  }
}

function showOffer(state: RecoveryState, deal: DealKey, lead: string[] = []): RecoveryTurn {
  return {
    state: go(state, { stage: "offerShown", pending: deal, shown: unique(state.shown, deal) }),
    bot: [...lines(...lead), card(deal), t("no pressure, take your time :)")],
  }
}

function farewell(state: RecoveryState, plain = false): RecoveryTurn {
  const bot = plain
    ? lines("sorry about that", "I'll stop here, you can close the chat anytime")
    : lines(pick(["no worries at all", "all good, no pressure", "totally fine"], state.turns), "if you change your mind I'm right here :)")
  return { state: go(state, { stage: "end", unknown: plain ? 2 : 0 }), bot }
}

/** Depois de uma recusa: oferece uma única alternativa mais simples, ou encerra. */
function declineOffer(state: RecoveryState, context: RecoveryContext, lead: string): RecoveryTurn {
  const declined = state.pending ? unique(state.declined, state.pending) : state.declined
  const next = go(state, { declined })
  if (available(next, "basic")) return askOffer(next, "basic", context, [lead])
  return farewell(next)
}

function nextDeal(state: RecoveryState): DealKey | null {
  return available(state, "exit") ? "exit" : available(state, "basic") ? "basic" : null
}

/* ------------------------------------------------------------------ */
/* Ramificações de objeção                                             */
/* ------------------------------------------------------------------ */

function priceReply(state: RecoveryState, context: RecoveryContext, kind: Reading["priceKind"]): RecoveryTurn {
  const next = go(state, { objections: unique(state.objections, "price") })

  if (kind === "value") {
    if (next.previewSeen) return askOffer(next, "exit", context, ["fair, I get it"])
    return {
      state: go(next, { stage: "previewAsk", infoGiven: true }),
      bot: lines("fair, I get it haha", "the full album has everything unlocked, not just a few pics", "want a little peek at what's in it?"),
      options: SHOW_ME_OPTIONS,
    }
  }

  if (kind === "moment") {
    if (available(next, "basic")) return askOffer(next, "basic", context, ["totally get it, no stress"])
    return farewell(next)
  }

  return {
    state: go(next, { stage: "planCheck" }),
    bot: lines("yeah, makes sense", "did you get to see the difference between the plans?"),
    options: PLAN_CHECK_OPTIONS,
  }
}

function priceBranch(state: RecoveryState, context: RecoveryContext, kind: Reading["priceKind"]): RecoveryTurn {
  if (state.objections.includes("price")) {
    const deal = nextDeal(state)
    if (!deal) return farewell(state)
    return askOffer(go(state), deal, context, ["yeah, got it"])
  }
  if (kind !== "unclear") return priceReply(state, context, kind)
  return {
    state: go(state, { stage: "priceDetail", objections: unique(state.objections, "price") }),
    bot: lines(pick(["ahh got it", "okay, I get it"], state.turns), "was it more the price itself, or just not the right moment?"),
    options: PRICE_KIND_OPTIONS,
  }
}

function infoBranch(state: RecoveryState, context: RecoveryContext): RecoveryTurn {
  const next = go(state, { objections: unique(state.objections, "info") })
  if (next.infoGiven) {
    if (next.previewSeen) return askOffer(next, "exit", context, ["that's pretty much it"])
    return {
      state: go(next, { stage: "previewAsk" }),
      bot: lines("I explained the main stuff above haha", "want a peek instead?"),
      options: SHOW_ME_OPTIONS,
    }
  }
  return {
    state: go(next, { stage: "previewAsk", infoGiven: true }),
    bot: lines("sure, quick version", "the full album has everything unlocked, the basic one is just a few selected photos", "want a little peek at what's inside?"),
    options: SHOW_ME_OPTIONS,
  }
}

function trustBranch(state: RecoveryState): RecoveryTurn {
  if (state.objections.includes("trust")) {
    return {
      state: go(state, { stage: "end" }),
      bot: lines("I get it, take your time and look at everything before you decide", "I'm here if you want to come back"),
    }
  }
  return {
    state: go(state, { stage: "trustAsk", objections: unique(state.objections, "trust") }),
    bot: lines("totally fair, good to check first", "payment goes through Stripe and you get your access right after paying", "does that help, or is something else bugging you?"),
    options: TRUST_OPTIONS,
  }
}

function undecidedBranch(state: RecoveryState): RecoveryTurn {
  if (state.objections.includes("undecided")) return farewell(state)
  return {
    state: go(state, { stage: "undecidedAsk", objections: unique(state.objections, "undecided") }),
    bot: lines("no rush at all haha", "is something specific still making you unsure?"),
    options: UNDECIDED_OPTIONS,
  }
}

function wrongBranch(state: RecoveryState): RecoveryTurn {
  return {
    state: go(state, { stage: "wrongAsk", objections: unique(state.objections, "wrong") }),
    bot: lines("ahh, what were you looking for?"),
  }
}

function curiousBranch(state: RecoveryState): RecoveryTurn {
  return {
    state: go(state, { stage: "previewAsk", objections: unique(state.objections, "curious") }),
    bot: lines("ahh nice, no rush at all", "you pick a package and get access to the content", "want a quick peek first?"),
    options: SHOW_ME_OPTIONS,
  }
}

/** Encaminha para a ramificação certa quando a mensagem é uma objeção reconhecida. */
function routeObjection(state: RecoveryState, reading: Reading, context: RecoveryContext): RecoveryTurn | null {
  switch (reading.intent) {
    case "price":
      return priceBranch(state, context, reading.priceKind)
    case "info":
      return infoBranch(state, context)
    case "trust":
      return trustBranch(state)
    case "undecided":
      return undecidedBranch(state)
    case "wrong":
      return wrongBranch(state)
    case "curious":
      return curiousBranch(state)
    default:
      return null
  }
}

function showPreview(state: RecoveryState, context: RecoveryContext): RecoveryTurn {
  const images = context.previews.slice(0, 2)
  const next = go(state, { previewSeen: true })
  if (images.length === 0) return askOffer(next, "exit", context, ["it's easier to see it from inside"])
  return {
    state: go(next, { stage: "afterPreview" }),
    bot: [
      t("here, just a little peek"),
      ...images.map<BotMessage>((src) => ({ kind: "image", src })),
      t("and that's only a small part, what do you think?"),
    ],
    options: AFTER_PREVIEW_OPTIONS,
  }
}

/**
 * Resposta não entendida. Nunca repete "what do you mean": primeiro oferece as opções
 * mais comuns, depois muda de assunto (prévia/oferta) e, se continuar perdida, encerra.
 */
function unknownReply(state: RecoveryState, context: RecoveryContext): RecoveryTurn {
  const count = state.unknown + 1
  const confused = state.confused + 1

  if (confused > 3) {
    return { state: { ...state, stage: "end", unknown: 2, confused }, bot: lines("no problem at all", "I'm here if you need anything :)") }
  }

  if (count === 1) {
    return {
      state: { ...state, stage: "discover", unknown: count, confused },
      bot: lines(pick(["sorry, I lost you for a sec haha", "hmm, I'm not sure I followed haha"], state.turns), "which one is closer to what happened?"),
      options: REASON_OPTIONS,
    }
  }

  if (state.previewSeen) {
    const deal = nextDeal(state)
    if (deal) return { ...askOffer({ ...state, confused }, deal, context, ["no worries, let me just show you something"]) }
    return { state: { ...state, stage: "end", unknown: 2, confused }, bot: lines("no problem at all", "I'm here if you need anything :)") }
  }

  return {
    state: go({ ...state, confused }, { stage: "previewAsk", infoGiven: true }),
    bot: lines("no worries, let me show you something instead", "want a little peek at what's inside?"),
    options: SHOW_ME_OPTIONS,
  }
}

/* ------------------------------------------------------------------ */
/* Roteador principal                                                  */
/* ------------------------------------------------------------------ */

function route(state: RecoveryState, input: string, context: RecoveryContext, hint?: ReplyHint): RecoveryTurn {
  const reading = read(input, hint)

  if (reading.intent === "irritated") return farewell(state, true)

  if (reading.intent === "ai") {
    return {
      state: go(state),
      bot: lines("yeah, this is an automated chat", "so I can't answer everything, but I can show what's included and the options"),
    }
  }

  if (reading.intent === "notInterested") return farewell(go(state))

  if (reading.intent === "interested") {
    const deal: DealKey = reading.wants === "basic" ? "basic" : (state.pending ?? "exit")
    if (state.shown.includes(deal)) return { state: go(state), bot: lines("just tap the button on the card :)") }
    return showOffer(state, deal, ["sure, here you go :)"])
  }

  switch (state.stage) {
    case "greet": {
      const branch = routeObjection(state, reading, context)
      if (branch) return branch

      if (state.opener === "ask" && reading.yes) {
        return {
          state: go(state, { stage: "discover" }),
          bot: lines("so I saw you were about to leave", pick(DISCOVER_QUESTIONS, state.turns)),
          options: REASON_OPTIONS,
        }
      }

      const bad = /\b(bad|sad|tired|stress|stressed|awful|terrible|meh|rough|depressed|sick|not good|not great)\b/.test(reading.text)
      const good = /\b(good|great|fine|well|awesome|amazing|happy|nice|better|alright|cool|excellent)\b/.test(reading.text)
      const askedBack = /\?|\b(you|u|wbu|hbu)\b/.test(reading.text)
      const mood = bad
        ? "ah, sorry to hear that, hope your day gets better"
        : askedBack
          ? "I'm good too, thanks for asking haha"
          : good
            ? "good good haha"
            : "haha nice"
      return {
        state: go(state, { stage: "discover" }),
        bot: lines(mood, pick(DISCOVER_QUESTIONS, state.turns)),
        options: REASON_OPTIONS,
      }
    }

    case "discover": {
      const branch = routeObjection(state, reading, context)
      if (branch) return branch
      if (reading.yes) {
        return { state: go(state), bot: lines("what was it?", "the price, what's inside, something else?"), options: REASON_OPTIONS }
      }
      if (reading.no) {
        return { state: go(state, { stage: "lookingAsk" }), bot: lines("ahh okay", "so you were just looking around?"), options: SHOW_ME_OPTIONS.map((o, i) => (i === 0 ? { ...o, label: "Yes, just looking" } : { ...o, label: "No, something else" })) }
      }
      return unknownReply(state, context)
    }

    case "lookingAsk": {
      const branch = routeObjection(state, reading, context)
      if (branch) return branch
      if (reading.yes) return curiousBranch(state)
      if (reading.no) return { state: go(state, { stage: "discover" }), bot: lines("then what made you leave?"), options: REASON_OPTIONS }
      return unknownReply(state, context)
    }

    case "priceDetail": {
      // Respostas vagas continuam no assunto do preço; só mudam de ramo se citarem outro tema.
      if (reading.intent === "info" || reading.intent === "trust" || reading.intent === "wrong") {
        return routeObjection(state, reading, context) ?? priceReply(state, context, reading.priceKind)
      }
      return priceReply(state, context, reading.priceKind)
    }

    case "planCheck": {
      if (reading.yes || reading.no) {
        if (state.infoGiven) {
          return {
            state: go(state, { stage: "planChoose" }),
            bot: lines("so which feels closer, the full album or the basic one?"),
            options: PLAN_CHOOSE_OPTIONS,
          }
        }
        return {
          state: go(state, { stage: "planChoose", infoGiven: true }),
          bot: lines("quick version", "the full album has everything unlocked, the basic one is just a few selected photos", "which one feels closer to what you want?"),
          options: PLAN_CHOOSE_OPTIONS,
        }
      }
      const branch = routeObjection(state, reading, context)
      if (branch) return branch
      return unknownReply(state, context)
    }

    case "planChoose": {
      if (reading.wants === "basic" && available(state, "basic")) return askOffer(state, "basic", context, ["makes sense"])
      if (reading.wants === "full" && available(state, "exit")) return askOffer(state, "exit", context, ["nice choice"])
      if (reading.yes && available(state, "exit")) return askOffer(state, "exit", context)
      if (reading.no) return farewell(state)
      const branch = routeObjection(state, reading, context)
      if (branch) return branch
      return unknownReply(state, context)
    }

    case "previewAsk": {
      if (reading.yes) return state.previewSeen ? askOffer(state, "exit", context) : showPreview(state, context)
      if (reading.no) {
        if (state.peekDeclined) return farewell(state)
        return {
          state: go(state, { stage: "discover", peekDeclined: true }),
          bot: lines("all good", "is there anything else you were unsure about?"),
          options: REASON_OPTIONS,
        }
      }
      const branch = routeObjection(state, reading, context)
      if (branch) return branch
      return unknownReply(state, context)
    }

    case "afterPreview": {
      if (reading.intent === "price") return priceBranch(state, context, reading.priceKind)
      if (reading.intent === "trust") return trustBranch(state)
      if (reading.yes || reading.positive) {
        const deal = nextDeal(state)
        if (!deal) return farewell(state)
        return askOffer(state, deal, context, ["glad you liked it"])
      }
      if (reading.no) return { state: go(state, { stage: "discover" }), bot: lines("ahh okay", "what was missing for you?"), options: REASON_OPTIONS }
      const branch = routeObjection(state, reading, context)
      if (branch) return branch
      return unknownReply(state, context)
    }

    case "trustAsk": {
      if (reading.intent === "price" || reading.intent === "info") return routeObjection(state, reading, context) ?? unknownReply(state, context)
      if (reading.yes) {
        const deal = nextDeal(state)
        if (!deal) return farewell(state)
        return askOffer(state, deal, context, ["glad it helps :)"])
      }
      if (reading.no || reading.intent === "trust") return trustBranch(state)
      const branch = routeObjection(state, reading, context)
      if (branch) return branch
      return unknownReply(state, context)
    }

    case "undecidedAsk": {
      if (reading.intent === "undecided") return undecidedBranch(state)
      const branch = routeObjection(state, reading, context)
      if (branch) return branch
      if (reading.yes) return { state: go(state, { stage: "discover" }), bot: lines("what is it?"), options: REASON_OPTIONS }
      if (reading.no || reading.intent === "other") {
        if (state.previewSeen) return askOffer(state, "exit", context, ["alright, take your time"])
        return {
          state: go(state, { stage: "previewAsk" }),
          bot: lines("alright, take your time", "want a little peek at what's inside while you decide?"),
          options: SHOW_ME_OPTIONS,
        }
      }
      return unknownReply(state, context)
    }

    case "wrongAsk": {
      if (state.previewSeen) {
        return {
          state: go(state, { stage: "end" }),
          bot: lines("got it", "honestly I only have what's on the page, so I get it if it's not what you wanted"),
        }
      }
      return {
        state: go(state, { stage: "previewAsk" }),
        bot: lines("got it", "honestly I only have what you saw on the page", "want a peek to see if it's close?"),
        options: SHOW_ME_OPTIONS,
      }
    }

    case "offerAsk": {
      if (reading.yes && state.pending) return showOffer(state, state.pending, ["sure :)"])
      if (reading.intent === "price") return declineOffer(state, context, "yeah, I get it")
      if (reading.no) return declineOffer(state, context, "no worries")
      const branch = routeObjection(state, reading, context)
      if (branch) return branch
      return unknownReply(state, context)
    }

    case "offerShown": {
      if (reading.yes) return { state: go(state), bot: lines("just tap the button on the card :)") }
      if (reading.intent === "price" || reading.no) return declineOffer(state, context, reading.no ? "no worries" : "yeah, I get it")
      if (reading.intent === "undecided") return { state: go(state), bot: lines("no rush, it'll be there whenever you want") }
      const branch = routeObjection(state, reading, context)
      if (branch) return branch
      return unknownReply(state, context)
    }

    case "end": {
      const branch = routeObjection(state, reading, context)
      if (branch && OBJECTIONS.includes(reading.intent) && state.objections.length < 4) return branch
      if (state.unknown >= 2) return { state, bot: [] }
      return { state: { ...state, unknown: state.unknown + 1 }, bot: lines("I'm still here haha", "anything else you wanna know?") }
    }
  }
}

/** Decide a próxima fala da modelo a partir do que o visitante escreveu (ou escolheu). */
export function advanceChat(state: RecoveryState, input: string, context: RecoveryContext, hint?: ReplyHint): RecoveryTurn {
  const turn = route(state, input, context, hint)
  return { ...turn, state: { ...turn.state, turns: state.turns + 1 } }
}
