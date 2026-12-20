"use client"

import { useCallback, useEffect, useState } from "react"
import { browserLang, isEnglish, translateAll } from "./recovery-i18n"

/**
 * Traduz textos de interface (escritos em inglês) para o idioma do navegador.
 * `ready` só vira true quando a tradução chegou (ou falhou), para não piscar em inglês.
 */
export function useTranslated(texts: string[]) {
  const [lang] = useState(browserLang)
  const key = texts.join("\u0001")
  const [state, setState] = useState<{ key: string; map: Record<string, string> } | null>(null)

  useEffect(() => {
    if (isEnglish(lang)) return
    let cancelled = false
    const list = key.split("\u0001")
    translateAll(list, lang).then((result) => {
      if (!cancelled) setState({ key, map: Object.fromEntries(list.map((text, index) => [text, result[index]])) })
    })
    return () => {
      cancelled = true
    }
  }, [key, lang])

  const tr = useCallback((text: string) => (state?.key === key ? (state.map[text] ?? text) : text), [state, key])
  const ready = isEnglish(lang) || state?.key === key

  return { lang, tr, ready }
}
