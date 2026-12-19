import type { ChatMessage, ChatReply, ChatStep, ExitChatConfig } from "./types"

export type ChatState = { stepId: string; visited: string[] }

export type ChatTurn = {
  state: ChatState
  /** Mensagens novas do bot, na ordem em que devem aparecer. */
  bot: ChatMessage[]
  /** Respostas rápidas disponíveis depois dessas mensagens. */
  replies: ChatReply[]
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()

function findStep(config: ExitChatConfig, id: string): ChatStep | undefined {
  return config.steps.find((step) => step.id === id)
}

function enter(config: ExitChatConfig, stepId: string, visited: string[]): ChatTurn | null {
  let step = findStep(config, stepId)
  if (!step) return null
  // Quem volta a um passo já visto segue para o passo de "retorno", se existir (evita repetir a mesma fala).
  if (visited.includes(step.id) && step.revisitNext) {
    const redirect = findStep(config, step.revisitNext)
    if (redirect) step = redirect
  }
  return {
    state: { stepId: step.id, visited: visited.includes(step.id) ? visited : [...visited, step.id] },
    bot: step.messages,
    replies: step.replies,
  }
}

export function startChat(config: ExitChatConfig): ChatTurn {
  const turn = enter(config, config.startStep, []) ?? enter(config, config.steps[0]?.id ?? "", [])
  return turn ?? { state: { stepId: "", visited: [] }, bot: [], replies: [] }
}

function matchReply(step: ChatStep, input: { replyId?: string; text?: string }): ChatReply | null {
  if (input.replyId) return step.replies.find((reply) => reply.id === input.replyId) ?? null
  const text = normalize(input.text ?? "")
  if (!text) return null
  return (
    step.replies.find((reply) => normalize(reply.label) === text) ??
    step.replies.find((reply) => reply.keywords.some((keyword) => normalize(keyword) && text.includes(normalize(keyword)))) ??
    null
  )
}

/** Decide a próxima fala com base no passo atual e no que o visitante respondeu (botão ou texto livre). */
export function advanceChat(config: ExitChatConfig, state: ChatState, input: { replyId?: string; text?: string }): ChatTurn {
  const step = findStep(config, state.stepId)
  const stay = (bot: ChatMessage[]): ChatTurn => ({ state, bot, replies: step?.replies ?? [] })
  if (!step) return { state, bot: [], replies: [] }

  const reply = matchReply(step, input)
  const nextId = reply?.next || (!reply ? step.fallbackNext : "")
  if (nextId) {
    const turn = enter(config, nextId, state.visited)
    if (turn) return turn
  }
  if (reply) return stay([])

  return stay([{ id: "fallback", kind: "text", text: config.fallbackText, title: "", price: "", image: "", buttonLabel: "", url: "" }])
}
