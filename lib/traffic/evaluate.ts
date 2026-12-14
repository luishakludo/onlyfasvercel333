import type { DeviceClass, TrafficConfig, TrafficContext, TrafficDecision, TrafficRules } from "./types"

// Rastreadores de pré-visualização de link e revisão de anúncios: nunca bloqueamos,
// senão o card do link some no WhatsApp/Telegram/Meta e a revisão de anúncios falha.
const PREVIEW_CRAWLERS =
  /facebookexternalhit|facebookcatalog|facebot|meta-externalagent|meta-externalfetcher|whatsapp|telegrambot|twitterbot|slackbot|discordbot|linkedinbot|skypeuripreview|pinterest/i

const BOT_PATTERN =
  /bot|crawl|spider|slurp|scrap|headless|phantomjs|puppeteer|playwright|selenium|lighthouse|curl\/|wget|python-requests|python-urllib|go-http-client|okhttp|java\/|libwww|httpclient|axios|node-fetch|undici|postman|insomnia|apachebench|monitor|uptime|preview/i

export function isPreviewCrawler(userAgent: string) {
  return PREVIEW_CRAWLERS.test(userAgent)
}

export function isBot(userAgent: string) {
  if (!userAgent.trim()) return true
  return BOT_PATTERN.test(userAgent) && !isPreviewCrawler(userAgent)
}

export function detectDevice(userAgent: string): DeviceClass {
  if (/ipad|tablet|playbook|silk|kindle/i.test(userAgent) || (/android/i.test(userAgent) && !/mobile/i.test(userAgent))) {
    return "tablet"
  }
  if (/mobi|iphone|ipod|android|windows phone|blackberry|opera mini/i.test(userAgent)) return "mobile"
  return "desktop"
}

// Chaves candidatas para o caminho: "p/modelo" -> ["p/modelo", "p"]; "page2" -> ["page2"].
export function policyKeyCandidates(path: string) {
  const clean = path.split("?")[0].replace(/^\/+|\/+$/g, "").toLowerCase()
  if (!clean) return []
  const first = clean.split("/")[0]
  return clean === first ? [clean] : [clean, first]
}

export function findPolicyKey(config: TrafficConfig, path: string) {
  return policyKeyCandidates(path).find((key) => key in config.pages) ?? null
}

export function resolveRules(config: TrafficConfig, path: string) {
  const key = findPolicyKey(config, path)
  const policy = key ? config.pages[key] : null
  const custom = Boolean(policy && policy.rulesMode === "custom")
  return { rules: custom && policy ? policy.rules : config.global.rules, key, custom }
}

export function evaluateRules(rules: TrafficRules, ctx: Pick<TrafficContext, "userAgent" | "country">) {
  const device = detectDevice(ctx.userAgent)
  const bot = isBot(ctx.userAgent)
  const preview = isPreviewCrawler(ctx.userAgent)

  if (preview) return { allowed: true, reason: "ok" as const, device, bot: false }

  if (rules.blockBots && bot) return { allowed: false, reason: "bot" as const, device, bot }

  if (!bot && !rules.devices[device]) return { allowed: false, reason: "device" as const, device, bot }

  if (rules.countryMode !== "all" && rules.countries.length > 0) {
    const country = ctx.country.toUpperCase()
    const listed = rules.countries.includes(country)
    // País desconhecido (sem geolocalização) nunca é bloqueado por engano.
    if (country) {
      if (rules.countryMode === "allow" && !listed) return { allowed: false, reason: "country" as const, device, bot }
      if (rules.countryMode === "block" && listed) return { allowed: false, reason: "country" as const, device, bot }
    }
  }

  return { allowed: true, reason: "ok" as const, device, bot }
}

export function decideTraffic(config: TrafficConfig, ctx: TrafficContext): TrafficDecision {
  const { rules, key, custom } = resolveRules(config, ctx.path)
  const result = evaluateRules(rules, ctx)
  return {
    ...result,
    rule: key ? (custom ? `Regra própria de ${key}` : `Regra global (via ${key})`) : "Regra global",
    rules,
    policyKey: key,
  }
}
