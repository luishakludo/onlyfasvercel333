/**
 * Navegadores marcam como "ignoráveis" as entradas de histórico criadas sem gesto real do
 * usuário. Por isso a entrada é criada ao carregar e criada de novo quando houver um gesto
 * que o navegador reconhece (toque, clique ou tecla), que é quando o botão voltar passa a
 * respeitá-la.
 *
 * No celular, encostar o dedo para arrastar a página (pointerdown/touchstart/scroll) NÃO conta
 * como gesto para o navegador. Por isso o guard continua à espera até haver ativação real do
 * usuário, em vez de se desarmar no primeiro toque de rolagem.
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

  const hasUserActivation = () => {
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } })
      .userActivation
    return activation ? activation.hasBeenActive : true
  }

  // Somente eventos que o navegador reconhece como ativação. pointerdown e touchstart ficam de fora.
  const events = ["pointerup", "touchend", "click", "keydown"] as const
  let done = false

  const onGesture = () => {
    if (done) return
    // A ativação é registrada junto com o evento; checa logo depois para garantir.
    window.setTimeout(() => {
      if (done || !hasUserActivation()) return
      done = true
      cleanup()
      push()
    }, 0)
  }

  const cleanup = () => {
    for (const name of events) window.removeEventListener(name, onGesture)
  }

  for (const name of events) window.addEventListener(name, onGesture, { passive: true })
  return () => {
    done = true
    cleanup()
  }
}
