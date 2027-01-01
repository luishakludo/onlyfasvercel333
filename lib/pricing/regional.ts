// Ajuste de preço por país: multiplica o valor base em dólar antes da conversão para a moeda local.
// 1 = preço cheio. Estimativa baseada em poder de compra (índice de nível de preços do Banco Mundial)
// e no ticket de compra por impulso de conteúdo digital em cada mercado. Edite os números aqui para calibrar.
export const REGIONAL_FACTORS: Record<string, number> = {
  TR: 0.4, // Turquia (TRY)
  MX: 0.5, // México (MXN)
  IN: 0.25, // Índia (INR)
  IQ: 0.4, // Iraque (cobrado em USD)
  IR: 0.3, // Irã (cobrado em USD)
}

// Nos países com ajuste regional, o Exclusivo custa este percentual do VIP (um pouco abaixo). Edite para calibrar.
export const EXCLUSIVE_VS_VIP = 0.92

export function isRegionalCountry(country: string | null | undefined): boolean {
  return regionalFactor(country) !== 1
}

export function regionalFactor(country: string | null | undefined): number {
  const factor = REGIONAL_FACTORS[(country ?? "").trim().toUpperCase()]
  return factor && factor > 0 ? factor : 1
}
