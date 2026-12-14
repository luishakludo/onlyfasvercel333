const GRAPH_VERSION = "v21.0"

export function capiConfigured() {
  return Boolean(process.env.META_CAPI_ACCESS_TOKEN)
}

type CapiEvent = {
  pixelId: string
  name: string
  eventId: string
  url: string
  userAgent: string
  ip: string
  fbp?: string
  fbc?: string
}

// Envia o mesmo evento do navegador pelo servidor. O event_id igual ao do pixel faz a Meta contar uma vez só.
export async function sendCapiEvent(event: CapiEvent) {
  const token = process.env.META_CAPI_ACCESS_TOKEN
  if (!token) return { sent: false as const, reason: "token-missing" }

  const payload: Record<string, unknown> = {
    data: [
      {
        event_name: event.name,
        event_time: Math.floor(Date.now() / 1000),
        event_id: event.eventId,
        event_source_url: event.url,
        action_source: "website",
        user_data: {
          client_ip_address: event.ip || undefined,
          client_user_agent: event.userAgent || undefined,
          fbp: event.fbp || undefined,
          fbc: event.fbc || undefined,
        },
      },
    ],
  }
  if (process.env.META_CAPI_TEST_CODE) payload.test_event_code = process.env.META_CAPI_TEST_CODE

  try {
    const response = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(event.pixelId)}/events?access_token=${encodeURIComponent(token)}`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
    )
    return response.ok ? { sent: true as const } : { sent: false as const, reason: `http-${response.status}` }
  } catch {
    return { sent: false as const, reason: "network" }
  }
}
