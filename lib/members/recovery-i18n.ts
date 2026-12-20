import type { ReplyHint } from "./recovery-chat"

const RTL = new Set(["ar", "he", "fa", "ur", "yi", "ps", "sd", "ug"])

/** Idioma do navegador do visitante (ex.: "pt-BR"). */
export function browserLang() {
  if (typeof navigator === "undefined") return "en"
  const value = navigator.languages?.[0] || navigator.language || "en"
  return /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/.test(value) ? value : "en"
}

export const isEnglish = (lang: string) => lang.toLowerCase().startsWith("en")

export const isRtl = (lang: string) => RTL.has(lang.toLowerCase().split("-")[0])

const translations = new Map<string, string>()
const keyOf = (lang: string, text: string) => `${lang}\u0000${text}`

async function post<T>(url: string, body: unknown, timeoutMs: number): Promise<T | null> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  } finally {
    window.clearTimeout(timer)
  }
}

/** Traduz do inglês para o idioma do visitante; se falhar, devolve o texto original. */
export async function translateAll(texts: string[], lang: string): Promise<string[]> {
  if (isEnglish(lang) || texts.length === 0) return texts
  const missing = [...new Set(texts.filter((text) => !translations.has(keyOf(lang, text))))]
  if (missing.length > 0) {
    const result = await post<{ texts: string[] }>("/api/recovery/translate", { texts: missing, lang }, 6000)
    if (result && result.texts.length === missing.length) {
      missing.forEach((text, index) => translations.set(keyOf(lang, text), result.texts[index]))
    }
  }
  return texts.map((text) => translations.get(keyOf(lang, text)) ?? text)
}

/** Pede à IA para entender o que o visitante quis dizer, em qualquer idioma. */
export async function classifyReply(text: string, lastBot: string, lang: string): Promise<ReplyHint | null> {
  const result = await post<{ hint: ReplyHint }>("/api/recovery/classify", { text, lastBot, lang }, 6000)
  return result?.hint ?? null
}
