const WINDOW_MS = 10 * 60 * 1000

const hits = new Map<string, { count: number; resetAt: number }>()

/** Limite simples por chave dentro de uma janela de 10 minutos (por instância do servidor). */
export function allowRequest(key: string, max: number) {
  const now = Date.now()
  if (hits.size > 5000) {
    for (const [stored, entry] of hits) if (entry.resetAt < now) hits.delete(stored)
  }
  const entry = hits.get(key)
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return true
  }
  entry.count += 1
  return entry.count <= max
}
