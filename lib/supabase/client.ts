import { createClient } from "@supabase/supabase-js"

// A URL e a chave vêm das variáveis de ambiente, se as duas existirem. Caso
// contrário usamos o projeto Supabase novo, para nunca misturar URL de um
// projeto com a chave de outro. A chave publishable é pública por design.
const ENV_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ENV_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const hasEnvPair = Boolean(ENV_URL && ENV_KEY)

export const SUPABASE_URL = hasEnvPair
  ? (ENV_URL as string)
  : "https://aeveadjfjmvrhlglujvq.supabase.co"
export const SUPABASE_ANON_KEY = hasEnvPair
  ? (ENV_KEY as string)
  : "sb_publishable_SAjRd8B3H8Gj5Ll21aDGjQ_5kWMSx8F"

// Singleton para o navegador (client components).
let browserClient: ReturnType<typeof createClient> | null = null

export function getSupabaseClient() {
  if (browserClient) return browserClient
  browserClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  })
  return browserClient
}

// Cliente pronto para uso direto.
export const supabase = getSupabaseClient()
