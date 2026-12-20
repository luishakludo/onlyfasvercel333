import { getServiceSupabase } from "./db"

// Os dados da área de membros ficam na tabela `settings` (a mesma do resto do painel),
// que o site já consegue ler e gravar. Cada registro é um JSON em texto.

function parse<T>(value: unknown): T | null {
  if (value === null || value === undefined) return null
  if (typeof value !== "string") return value as T
  try {
    return JSON.parse(value) as T
  } catch {
    return null
  }
}

export async function kvGet<T>(key: string): Promise<T | null> {
  const { data, error } = await getServiceSupabase().from("settings").select("value").eq("key", key).maybeSingle()
  if (error) throw error
  return parse<T>(data?.value)
}

export async function kvSet(key: string, value: unknown) {
  const { error } = await getServiceSupabase()
    .from("settings")
    .upsert({ key, value: JSON.stringify(value), updated_at: new Date().toISOString() }, { onConflict: "key" })
  if (error) throw error
}

export async function kvDelete(key: string) {
  const { error } = await getServiceSupabase().from("settings").delete().eq("key", key)
  if (error) throw error
}

export async function kvList<T>(prefix: string, limit = 1000): Promise<T[]> {
  const { data, error } = await getServiceSupabase().from("settings").select("key, value").like("key", `${prefix}%`).limit(limit)
  if (error) throw error
  return (data ?? []).flatMap((row) => {
    const value = parse<T>(row.value)
    return value === null ? [] : [value]
  })
}
