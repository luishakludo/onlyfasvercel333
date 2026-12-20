import { MEMBERS_CONFIG } from "./hardcoded"
import type { ExitChatConfig, MembersConfig } from "./types"

export async function getMembersConfig(): Promise<MembersConfig> {
  return MEMBERS_CONFIG
}

/** Chat de saída de uma página, só se estiver ligado e tiver passos. */
export async function getExitChat(slug: string): Promise<ExitChatConfig | null> {
  const chat = MEMBERS_CONFIG.exitChats[slug]
  return chat?.enabled && chat.steps.length > 0 ? chat : null
}
