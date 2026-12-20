import { cache } from "react"
import { z } from "zod"
import { membersConfigured } from "./db"
import { MEMBERS_CONFIG } from "./hardcoded"
import { kvGet, kvSet } from "./kv"
import type { ExitChatConfig, MembersConfig } from "./types"

// Chat de saída e ofertas extras ficam no código (./hardcoded.ts).
// Só a entrega de cada página (dentro da In Priv + boas-vindas) é editável no painel.
const DELIVERY_KEY = "members:delivery"

export const deliveryPageSchema = z.object({
  inApp: z.boolean(),
  welcome: z.string().max(600).default(""),
})

export const deliverySettingsSchema = z.object({
  pages: z.record(deliveryPageSchema).default({}),
})

export type DeliveryPage = z.infer<typeof deliveryPageSchema>
export type DeliverySettings = z.infer<typeof deliverySettingsSchema>

export async function getDeliverySettingsStrict(): Promise<DeliverySettings> {
  const parsed = deliverySettingsSchema.safeParse(await kvGet<unknown>(DELIVERY_KEY))
  return parsed.success ? parsed.data : { pages: {} }
}

export async function saveDeliverySettings(input: unknown) {
  const settings = deliverySettingsSchema.parse(input)
  await kvSet(DELIVERY_KEY, settings)
  return settings
}

function withDelivery(settings: DeliverySettings): MembersConfig {
  const inAppDelivery = new Set(MEMBERS_CONFIG.inAppDelivery)
  const profiles = { ...MEMBERS_CONFIG.profiles }
  for (const [slug, page] of Object.entries(settings.pages)) {
    if (page.inApp) inAppDelivery.add(slug)
    else inAppDelivery.delete(slug)
    if (page.welcome.trim()) profiles[slug] = { welcome: page.welcome.trim() }
  }
  return { ...MEMBERS_CONFIG, inAppDelivery: [...inAppDelivery], profiles }
}

/** Nunca lança: se o banco falhar, vale a configuração fixa do código. */
export const getMembersConfig = cache(async (): Promise<MembersConfig> => {
  if (!membersConfigured()) return MEMBERS_CONFIG
  try {
    return withDelivery(await getDeliverySettingsStrict())
  } catch (error) {
    console.error("[members] delivery load failed", error instanceof Error ? error.message : "unknown")
    return MEMBERS_CONFIG
  }
})

/** Chat de saída de uma página, só se estiver ligado e tiver passos. */
export async function getExitChat(slug: string): Promise<ExitChatConfig | null> {
  const chat = MEMBERS_CONFIG.exitChats[slug]
  return chat?.enabled && chat.steps.length > 0 ? chat : null
}
