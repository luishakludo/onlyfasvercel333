export type DeviceClass = "mobile" | "tablet" | "desktop"
export type CountryMode = "all" | "allow" | "block"
export type BlockAction = "not-found" | "redirect"

export type TrafficRules = {
  devices: Record<DeviceClass, boolean>
  countryMode: CountryMode
  countries: string[]
  blockBots: boolean
  blockAction: BlockAction
  redirectUrl: string
  noindex: boolean
}

export type PagePolicy = {
  rulesMode: "inherit" | "custom"
  rules: TrafficRules
  // Vazio = mantém o pixel que já está no código da página.
  pixel: { facebook: string; utmify: string }
  events: { initiateCheckout: boolean; serverSide: boolean }
}

export type TrafficConfig = {
  global: {
    rules: TrafficRules
    preserveParams: boolean
    forwardToExternal: boolean
  }
  pages: Record<string, PagePolicy>
}

export type TrafficContext = {
  path: string
  userAgent: string
  country: string
}

export type TrafficDecision = {
  allowed: boolean
  reason: "ok" | "device" | "country" | "bot"
  rule: string
  device: DeviceClass
  bot: boolean
  rules: TrafficRules
  policyKey: string | null
}
