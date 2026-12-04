"use client"

import { LogOut, Mail, ReceiptText, ShieldCheck, Sparkles, UserRound, Wallet } from "lucide-react"
import useSWR from "swr"
import type { User } from "@supabase/supabase-js"
import { getSupabaseClient } from "@/lib/supabase/client"
import { getInitials, getUserName, getUserRole } from "@/lib/home/use-home-user"

type Purchase = {
  id: string
  amount: number
  status: string
  planName: string
  createdAt: string
  paidAt: string | null
  creatorName: string | null
}

type AccountViewProps = {
  user: User | null
  ready: boolean
  onLogin: () => void
  onSignup: () => void
}

const STATUS_LABEL: Record<string, string> = {
  pago: "Pago",
  pendente: "Pendente",
  estornado: "Estornado",
  cancelado: "Cancelado",
}

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
}

async function fetchPurchases(): Promise<Purchase[]> {
  const { data } = await getSupabaseClient().auth.getSession()
  const token = data.session?.access_token
  if (!token) return []

  const response = await fetch("/api/home/purchases", {
    headers: { Authorization: `Bearer ${token}` },
  })
  const body = (await response.json()) as { purchases?: Purchase[]; error?: string }
  if (!response.ok) throw new Error(body.error || "Não foi possível carregar suas compras.")
  return body.purchases ?? []
}

export function AccountView({ user, ready, onLogin, onSignup }: AccountViewProps) {
  const { data: purchases, error, isLoading } = useSWR(
    user ? ["home-purchases", user.id] : null,
    fetchPurchases,
    { revalidateOnFocus: true },
  )

  if (!ready) {
    return <div className="h-64 animate-pulse rounded-3xl bg-home-ink/5" aria-hidden="true" />
  }

  if (!user) {
    return (
      <section className="flex flex-col items-center gap-5 rounded-3xl bg-home-surface px-6 py-10 text-center shadow-sm">
        <span className="grid size-16 place-items-center rounded-full bg-home-accent/15 text-home-accent">
          <UserRound className="size-8" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-balance text-2xl font-extrabold">Sua conta Privacy</h1>
          <p className="text-pretty text-sm leading-relaxed text-home-muted">
            Cadastre-se com e-mail e senha. Seu login fica salvo neste aparelho e todas as suas compras aparecem aqui.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2.5">
          <button
            type="button"
            onClick={onSignup}
            className="h-12 rounded-full bg-home-accent text-sm font-bold text-home-surface"
          >
            Criar conta
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="h-12 rounded-full border border-home-ink/15 text-sm font-semibold text-home-ink"
          >
            Já tenho conta
          </button>
        </div>
      </section>
    )
  }

  const name = getUserName(user)
  const isCreator = getUserRole(user) === "creator"
  const paid = (purchases ?? []).filter((purchase) => purchase.status === "pago")
  const totalSpent = paid.reduce((sum, purchase) => sum + purchase.amount, 0)

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-5 rounded-3xl bg-home-surface p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-home-accent/15 text-xl font-extrabold text-home-accent">
            {getInitials(name)}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="truncate text-xl font-extrabold">{name}</h1>
            <p className="flex items-center gap-1.5 truncate text-sm text-home-muted">
              <Mail className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{user.email}</span>
            </p>
            {isCreator && (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-home-accent">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Conta de criador(a)
              </span>
            )}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1 rounded-2xl bg-home-bg p-4">
            <dt className="flex items-center gap-1.5 text-xs font-semibold text-home-muted">
              <ReceiptText className="size-4" aria-hidden="true" />
              Compras pagas
            </dt>
            <dd className="text-2xl font-extrabold">{paid.length}</dd>
          </div>
          <div className="flex flex-col gap-1 rounded-2xl bg-home-bg p-4">
            <dt className="flex items-center gap-1.5 text-xs font-semibold text-home-muted">
              <Wallet className="size-4" aria-hidden="true" />
              Total investido
            </dt>
            <dd className="text-2xl font-extrabold">{currency.format(totalSpent)}</dd>
          </div>
        </dl>

        <p className="flex items-start gap-2 rounded-2xl bg-home-bg p-3 text-xs leading-relaxed text-home-muted">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-home-accent" aria-hidden="true" />
          Você continua conectado neste aparelho. Para acessar de outro lugar, entre com o mesmo e-mail e a mesma senha.
        </p>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="purchases-title">
        <h2 id="purchases-title" className="text-lg font-extrabold">
          Minhas compras
        </h2>

        {isLoading && <div className="h-24 animate-pulse rounded-3xl bg-home-ink/5" aria-hidden="true" />}

        {error && (
          <p role="alert" className="rounded-2xl bg-home-accent/10 p-4 text-sm text-home-ink">
            {error.message}
          </p>
        )}

        {!isLoading && !error && (purchases ?? []).length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-3xl bg-home-surface px-6 py-8 text-center shadow-sm">
            <ReceiptText className="size-8 text-home-muted" aria-hidden="true" />
            <p className="text-sm font-semibold">Nenhuma compra ainda</p>
            <p className="text-pretty text-sm text-home-muted">
              Quando você comprar com o e-mail {user.email}, o pedido aparece aqui.
            </p>
          </div>
        )}

        <ul className="flex flex-col gap-3">
          {(purchases ?? []).map((purchase) => (
            <li
              key={purchase.id}
              className="flex items-center justify-between gap-3 rounded-3xl bg-home-surface p-4 shadow-sm"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-sm font-bold">{purchase.planName}</span>
                <span className="truncate text-xs text-home-muted">
                  {purchase.creatorName ? `${purchase.creatorName} · ` : ""}
                  {formatDate(purchase.paidAt ?? purchase.createdAt)}
                </span>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-sm font-extrabold">{currency.format(purchase.amount)}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    purchase.status === "pago"
                      ? "bg-home-accent/15 text-home-accent"
                      : "bg-home-ink/10 text-home-muted"
                  }`}
                >
                  {STATUS_LABEL[purchase.status] ?? purchase.status}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <button
        type="button"
        onClick={() => {
          void getSupabaseClient().auth.signOut()
        }}
        className="flex h-12 items-center justify-center gap-2 rounded-full border border-home-ink/15 text-sm font-semibold text-home-ink"
      >
        <LogOut className="size-4" aria-hidden="true" />
        Sair da conta
      </button>
    </div>
  )
}
