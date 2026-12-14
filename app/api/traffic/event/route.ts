import { NextResponse } from "next/server"
import { z } from "zod"
import { sendCapiEvent } from "@/lib/traffic/capi"
import { resolvePixels } from "@/lib/traffic/pixels"
import { getTrafficConfig } from "@/lib/traffic/store"

const bodySchema = z.object({
  name: z.literal("InitiateCheckout"),
  target: z.string().regex(/^[a-z0-9][a-z0-9/_-]{0,59}$/i),
  eventId: z.string().regex(/^[a-z0-9-]{8,60}$/i),
  url: z.string().max(1000).optional(),
})

function cookieValue(header: string, name: string) {
  const match = header.split(";").find((part) => part.trim().startsWith(`${name}=`))
  return match ? decodeURIComponent(match.trim().slice(name.length + 1)) : undefined
}

// Diz ao navegador se deve disparar o evento (conforme o painel) e, se ativado, envia o espelho pelo servidor.
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ fire: false }, { status: 400 })

  const { name, target, eventId, url } = parsed.data
  const config = await getTrafficConfig()
  const policy = config.pages[target.toLowerCase()]
  if (!policy?.events.initiateCheckout) return NextResponse.json({ fire: false })

  if (policy.events.serverSide) {
    const pixelId = resolvePixels(target.toLowerCase(), policy.pixel).facebook
    if (pixelId) {
      const cookies = request.headers.get("cookie") ?? ""
      const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()
      await sendCapiEvent({
        pixelId,
        name,
        eventId,
        url: url ?? request.headers.get("referer") ?? "",
        userAgent: request.headers.get("user-agent") ?? "",
        ip,
        fbp: cookieValue(cookies, "_fbp"),
        fbc: cookieValue(cookies, "_fbc"),
      })
    }
  }

  return NextResponse.json({ fire: true })
}
