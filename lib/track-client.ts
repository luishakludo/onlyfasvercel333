export type TrackType = "view" | "click" | "checkout" | "back" | "popup_close" | "downsell_view" | "downsell_close"

const VISITOR_KEY = "vid"

// Identificador anônimo guardado no navegador só para contar pessoas únicas.
function visitorId() {
  try {
    const saved = window.localStorage.getItem(VISITOR_KEY)
    if (saved && /^[a-z0-9-]{8,40}$/i.test(saved)) return saved
    const created = crypto.randomUUID()
    window.localStorage.setItem(VISITOR_KEY, created)
    return created
  } catch {
    return undefined
  }
}

export function trackEvent(type: TrackType, target: string, offer?: string) {
  try {
    const body = JSON.stringify({
      type,
      target,
      offer,
      vid: visitorId(),
      eventId: crypto.randomUUID(),
      eventAt: new Date().toISOString(),
    })
    if (navigator.sendBeacon?.("/api/admin/track", new Blob([body], { type: "application/json" }))) return
    void fetch("/api/admin/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {})
  } catch {
    // Métrica nunca pode quebrar a página.
  }
}
