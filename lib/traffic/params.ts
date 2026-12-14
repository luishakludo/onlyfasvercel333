// Parâmetros de campanha que precisam sobreviver à navegação para não quebrar a atribuição.
export const CAMPAIGN_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "utm_id",
  "fbclid",
  "gclid",
  "gbraid",
  "wbraid",
  "ttclid",
  "msclkid",
  "src",
  "sck",
  "xcod",
  "ref",
] as const

export const STORAGE_KEY = "trf_params"
export const COOKIE_KEY = "trf_params"

export type CampaignParams = Record<string, string>

export function pickCampaignParams(search: string): CampaignParams {
  const found: CampaignParams = {}
  const query = new URLSearchParams(search)
  for (const key of CAMPAIGN_PARAMS) {
    const value = query.get(key)
    if (value && value.length <= 300) found[key] = value
  }
  return found
}

// Adiciona só o que está faltando na URL; nunca sobrescreve parâmetro que já existe.
export function applyParams(url: URL, params: CampaignParams) {
  let changed = false
  for (const [key, value] of Object.entries(params)) {
    if (!url.searchParams.has(key)) {
      url.searchParams.set(key, value)
      changed = true
    }
  }
  return changed
}

// Formato oficial do cookie _fbc da Meta, usado quando o pixel ainda não carregou.
export function buildFbc(fbclid: string, timestamp = Date.now()) {
  return `fb.1.${timestamp}.${fbclid}`
}
