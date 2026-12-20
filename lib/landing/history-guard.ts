/**
 * Navegadores marcam como "ignoráveis" as entradas de histórico criadas antes de qualquer
 * gesto do usuário. Por isso a entrada é criada ao carregar e criada de novo no primeiro
 * gesto (toque, clique ou tecla), que é quando o botão voltar passa a respeitá-la.
 */
export function armHistoryGuard(state: Record<string, unknown>): () => void {
  if (typeof window === "undefined") return () => {}

  const push = () => {
    try {
      window.history.pushState(state, "", window.location.href)
    } catch {
      // O navegador pode bloquear alterações no histórico.
    }
  }

  push()

  const events = ["pointerdown", "touchend", "click", "keydown"] as const
  const onFirstGesture = () => {
    cleanup()
    push()
  }
  const cleanup = () => {
    for (const name of events) window.removeEventListener(name, onFirstGesture)
  }

  for (const name of events) window.addEventListener(name, onFirstGesture, { passive: true })
  return cleanup
}
