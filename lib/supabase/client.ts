import { createClient } from "@supabase/supabase-js"

// A URL e a anon key vêm das variáveis de ambiente. Só usamos o par antigo
// se as duas variáveis não estiverem definidas, para nunca misturar URL de um
// projeto com a chave de outro.
const ENV_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ENV_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const hasEnvPair = Boolean(ENV_URL && ENV_KEY)

export const SUPABASE_URL = hasEnvPair
  ? (ENV_URL as string)
  : "https://dyvfkwnhfboiypkzumxx.supabase.co"
export const SUPABASE_ANON_KEY = hasEnvPair
  ? (ENV_KEY as string)
  : "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR5dmZrd25oZmJvaXlwa3p1bXh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY5OTI1MDYsImV4cCI6MjEwMjU2ODUwNn0.2Bh2iKAVyPWI-QjP0_pM8lKZDR9I1b1CGbcGzLZWmUM"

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
