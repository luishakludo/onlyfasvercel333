import { NextResponse } from "next/server"
import { MembersUnavailableError } from "./db"

export function membersFailure(error: unknown, label: string) {
  if (error instanceof MembersUnavailableError) {
    return NextResponse.json({ error: error.message, code: "not_configured" }, { status: 503 })
  }
  const message = error instanceof Error ? error.message : "unknown"
  console.error(`[members:${label}]`, message)
  const missingTable = /member_(settings|entitlements|deliverables)|schema cache|does not exist/i.test(message)
  return NextResponse.json(
    { error: missingTable ? "O banco da área de membros ainda não foi criado (rode scripts/membros.sql)." : "Não foi possível concluir agora.", code: missingTable ? "not_migrated" : "failed" },
    { status: missingTable ? 503 : 500 },
  )
}

export const unauthorized = () => NextResponse.json({ error: "Sessão inválida. Entre novamente." }, { status: 401 })
