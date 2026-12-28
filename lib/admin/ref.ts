// Origem da venda: o redirecionador (chat2, chat4, natally...) que levou a pessoa até a página.
export const REF_COOKIE = "kane_ref"
export const REF_PARAM = "ref"
export const REF_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

const REF_PATTERN = /^[a-z0-9][a-z0-9_-]{0,39}$/i

export function cleanRef(value: string | null | undefined): string | undefined {
  const trimmed = (value ?? "").trim()
  return REF_PATTERN.test(trimmed) ? trimmed.toLowerCase() : undefined
}

/** Lê a origem gravada no cookie da requisição (usado nas rotas de tracking e de checkout). */
export function refFromRequest(request: Request): string | undefined {
  const cookie = request.headers.get("cookie") ?? ""
  const match = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${REF_COOKIE}=`))
  return match ? cleanRef(decodeURIComponent(match.slice(REF_COOKIE.length + 1))) : undefined
}
