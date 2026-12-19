import { getServerSupabase } from "@/lib/supabase/server"

export function bearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? ""
  const match = /^Bearer ([A-Za-z0-9_-]{20,200})$/.exec(header)
  return match ? match[1] : null
}

/** Descobre a conta dona do token de sessão (mesma regra do login da /home). */
export async function accountIdFromToken(token: string | null | undefined): Promise<string | null> {
  if (!token || token.length < 20 || token.length > 200) return null
  const { data, error } = await getServerSupabase().rpc("inpriv_resolve_account", { p_token: token })
  return error || typeof data !== "string" ? null : data
}

export function accountIdFromRequest(request: Request) {
  return accountIdFromToken(bearerToken(request))
}
