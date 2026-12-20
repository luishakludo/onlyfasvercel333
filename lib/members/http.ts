import { NextResponse } from "next/server"
import { MembersUnavailableError } from "./db"

export function membersFailure(error: unknown, label: string) {
  if (error instanceof MembersUnavailableError) {
    return NextResponse.json({ error: error.message, code: "not_configured" }, { status: 503 })
  }
  const message = error instanceof Error ? error.message : "unknown"
  console.error(`[members:${label}]`, message)
  const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code?: unknown }).code) : ""
  const noPermission = code === "42501" || /permission denied/i.test(message)
  const missingTable = !noPermission && /member_(settings|entitlements|deliverables)|schema cache|does not exist/i.test(message)
  if (noPermission) {
    return NextResponse.json(
      { error: "O banco da área de membros existe, mas está sem permissão de acesso. Rode o arquivo scripts/membros.sql inteiro no SQL Editor do Supabase.", code: "no_permission" },
      { status: 503 },
    )
  }
  return NextResponse.json(
    { error: missingTable ? "O banco da área de membros ainda não foi criado (rode scripts/membros.sql)." : "Não foi possível concluir agora.", code: missingTable ? "not_migrated" : "failed" },
    { status: missingTable ? 503 : 500 },
  )
}

export const unauthorized = () => NextResponse.json({ error: "Sessão inválida. Entre novamente." }, { status: 401 })
