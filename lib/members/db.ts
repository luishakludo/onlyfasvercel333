import { createClient } from "@supabase/supabase-js"
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/supabase/client"

export const CONTENT_BUCKET = "member-content"

export class MembersUnavailableError extends Error {
  constructor() {
    super("A área de membros ainda não foi ativada no servidor.")
  }
}

/** Sempre disponível: sem chave de serviço, usa a mesma conexão do resto do site. */
export function membersConfigured() {
  return true
}

/**
 * Cliente só do servidor. Usa a chave de serviço quando ela existe; senão usa a mesma
 * URL e chave pública que o resto do site (as tabelas de membros têm política para `anon`
 * em scripts/membros.sql). As rotas validam a sessão ou o painel admin antes de chegar aqui.
 */
export function getServiceSupabase() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
