import { NextResponse } from "next/server"
import { z } from "zod"
import { isAdminAuthed } from "@/lib/admin/auth"
import { decideTraffic } from "@/lib/traffic/evaluate"
import { trafficConfigSchema } from "@/lib/traffic/schema"
import { defaultTrafficConfig } from "@/lib/traffic/defaults"
import { getTrafficConfig } from "@/lib/traffic/store"

const bodySchema = z.object({
  path: z.string().trim().max(80),
  device: z.enum(["mobile", "tablet", "desktop", "bot"]),
  country: z.string().trim().max(2).default(""),
  // Rascunho ainda não salvo: o teste usa o que está na tela.
  draft: trafficConfigSchema.optional(),
})

const USER_AGENTS = {
  mobile: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
  tablet: "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
  desktop: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
  bot: "python-requests/2.31",
} as const

export async function POST(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos." }, { status: 400 })

  const config = parsed.data.draft ?? (await getTrafficConfig({ fresh: true })) ?? defaultTrafficConfig()
  const decision = decideTraffic(config as Parameters<typeof decideTraffic>[0], {
    path: parsed.data.path,
    userAgent: USER_AGENTS[parsed.data.device],
    country: parsed.data.country.toUpperCase(),
  })
  return NextResponse.json({
    allowed: decision.allowed,
    reason: decision.reason,
    rule: decision.rule,
    action: decision.allowed ? null : decision.rules.blockAction,
    redirectUrl: decision.rules.redirectUrl,
  })
}
