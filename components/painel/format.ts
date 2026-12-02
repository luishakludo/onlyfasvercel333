const regionNames = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["pt-BR"], { type: "region" }) : null

export function countryName(code: string) {
  if (!code || code === "??" || code.length !== 2) return "Desconhecido"
  try {
    return regionNames?.of(code) ?? code
  } catch {
    return code
  }
}

export const usd = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD" })
export const int = new Intl.NumberFormat("pt-BR")

export function pct(part: number, total: number) {
  if (!total) return "0%"
  return `${((part / total) * 100).toFixed(1).replace(".", ",")}%`
}

export function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: currency.toUpperCase() }).format(amount)
  } catch {
    return `${amount} ${currency}`
  }
}

export const fetcher = async (url: string) => {
  const res = await fetch(url, { cache: "no-store" })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? "Erro ao carregar.")
  return data
}
