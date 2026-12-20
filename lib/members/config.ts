import { cache } from "react"
import { membersConfigured } from "./db"
import { kvGet, kvSet } from "./kv"
import { defaultMembersConfig, parseMembersConfig, type ExitChatConfig, type MembersConfig } from "./types"

const CONFIG_KEY = "members:config"

async function load(): Promise<MembersConfig> {
  return parseMembersConfig(await kvGet<unknown>(CONFIG_KEY))
}

/** Nunca lança: se a área de membros não estiver ativa, as páginas seguem com tudo desligado. */
export const getMembersConfig = cache(async (): Promise<MembersConfig> => {
  if (!membersConfigured()) return defaultMembersConfig()
  try {
    return await load()
  } catch (error) {
    console.error("[members] config load failed", error instanceof Error ? error.message : "unknown")
    return defaultMembersConfig()
  }
})

export async function getMembersConfigStrict() {
  return load()
}

export async function saveMembersConfig(input: unknown) {
  const config = parseMembersConfig(input)
  await kvSet(CONFIG_KEY, config)
  return config
}

/** Chat de saída de uma página, só se estiver ligado e tiver passos. */
export async function getExitChat(slug: string): Promise<ExitChatConfig | null> {
  const chat = (await getMembersConfig()).exitChats[slug]
  return chat?.enabled && chat.steps.length > 0 ? chat : null
}
