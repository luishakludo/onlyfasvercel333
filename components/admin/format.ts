const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["pt-BR"], { type: "region" }) : null

export function countryName(code: string) {
  if (!code || code === "??" || code.length !== 2) return "Desconhecido"
  try {
    return regionNames?.of(code) ?? code
  } catch {
    return code
  }
}

const usdFormat = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD" })
const intFormat = new Intl.NumberFormat("pt-BR")

export const formatUsd = (value: number) => usdFormat.format(value)
export const formatInt = (value: number) => intFormat.format(value)

export function formatPct(part: number, total: number) {
  if (!total) return "0%"
  return `${((part / total) * 100).toFixed(1).replace(".", ",")}%`
}

export function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: currency.toUpperCase() }).format(amount)
  } catch {
    return `${amount} ${currency}`
  }
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}
