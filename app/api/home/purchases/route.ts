import { NextResponse } from "next/server"
import { getServerSupabase } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

type CreatorRow = { name: string | null; handle: string | null }

type PaymentRow = {
  id: string
  amount: number | string | null
  status: string | null
  plan_name: string | null
  created_at: string
  paid_at: string | null
  models: CreatorRow | CreatorRow[] | null
}

// Escapa os curingas do ILIKE para o e-mail ser comparado literalmente.
function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`)
}

export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim()
  if (!token) {
    return NextResponse.json({ error: "Faça login para ver suas compras." }, { status: 401 })
  }

  const supabase = getServerSupabase()
  const { data: userData, error: userError } = await supabase.auth.getUser(token)
  const email = userData.user?.email

  if (userError || !email) {
    return NextResponse.json({ error: "Sessão inválida. Entre novamente." }, { status: 401 })
  }

  const { data, error } = await supabase
    .from("payments")
    .select("id, amount, status, plan_name, created_at, paid_at, models(name, handle)")
    .ilike("email", escapeLike(email))
    .order("created_at", { ascending: false })
    .limit(50)

  if (error) {
    return NextResponse.json({ error: "Não foi possível carregar suas compras." }, { status: 500 })
  }

  const purchases = ((data ?? []) as unknown as PaymentRow[]).map((row) => {
    const creator = Array.isArray(row.models) ? row.models[0] : row.models
    return {
      id: row.id,
      amount: Number(row.amount ?? 0),
      status: row.status ?? "pendente",
      planName: row.plan_name ?? "Compra",
      createdAt: row.created_at,
      paidAt: row.paid_at,
      creatorName: creator?.name || creator?.handle || null,
    }
  })

  return NextResponse.json({ purchases })
}
