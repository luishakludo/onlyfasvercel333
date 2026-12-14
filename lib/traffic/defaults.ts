import type { PagePolicy, TrafficConfig, TrafficRules } from "./types"

export function openRules(): TrafficRules {
  return {
    devices: { mobile: true, tablet: true, desktop: true },
    countryMode: "all",
    countries: [],
    blockBots: false,
    blockAction: "not-found",
    redirectUrl: "",
    noindex: false,
  }
}

export function defaultPolicy(): PagePolicy {
  return {
    rulesMode: "inherit",
    rules: openRules(),
    pixel: { facebook: "", utmify: "" },
    events: { initiateCheckout: false, serverSide: false },
  }
}

// Padrão totalmente permissivo: sem configuração salva, o site se comporta exatamente como antes.
export function defaultTrafficConfig(): TrafficConfig {
  return {
    global: { rules: openRules(), preserveParams: true, forwardToExternal: false },
    pages: {},
  }
}

// Páginas de venda e landing pages que aparecem no painel mesmo sem regra salva.
export const KNOWN_TRAFFIC_PAGES: { key: string; label: string }[] = [
  { key: "page", label: "Page" },
  { key: "page1", label: "Page 1" },
  { key: "page2", label: "Page 2" },
  { key: "page3", label: "Page 3" },
  { key: "page4", label: "Page 4" },
  { key: "priv-en5", label: "priv-en5" },
  { key: "priv-en6", label: "priv-en6" },
  { key: "priv-en8", label: "priv-en8" },
  { key: "priv-en9", label: "priv-en9" },
  { key: "en", label: "Home internacional (/en)" },
]
