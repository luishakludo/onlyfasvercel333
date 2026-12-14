// Pixels que já estão nos layouts de cada página. São o padrão quando o painel não define outro.
export const BUILT_IN_PIXELS: Record<string, { facebook?: string; utmify?: string; utmifyIsStripe?: boolean }> = {
  page2: { facebook: "1148335331148737" },
  page3: { facebook: "1181057741029508", utmify: "6b19f2bcbfaea06b7cd41601", utmifyIsStripe: true },
  page4: { facebook: "1181057741029508", utmify: "6b19f2bcbfaea06b7cd41601", utmifyIsStripe: true },
}

export function resolvePixels(
  slug: string,
  override: { facebook: string; utmify: string } | undefined,
) {
  const builtIn = BUILT_IN_PIXELS[slug] ?? {}
  return {
    facebook: override?.facebook?.trim() || builtIn.facebook || "",
    utmify: override?.utmify?.trim() || builtIn.utmify || "",
    utmifyIsStripe: builtIn.utmifyIsStripe ?? true,
  }
}
