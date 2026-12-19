import { createClient } from "@supabase/supabase-js"
import { SUPABASE_URL } from "@/lib/supabase/client"

export const CONTENT_BUCKET = "member-content"

export class MembersUnavailableError extends Error {
  constructor() {
    super("A área de membros ainda não foi ativada no servidor.")
  }
}

export function membersConfigured() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
}

/**
 * Cliente com a chave de serviço, só no servidor. As tabelas de membros não têm nenhuma
 * política pública: tudo passa pelas rotas, que antes validam a sessão ou o painel admin.
 */
export function getServiceSupabase() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) throw new MembersUnavailableError()
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
