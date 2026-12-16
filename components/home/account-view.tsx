"use client"

import { useState } from "react"
import { CheckCircle2, ChevronRight, Clock, Loader2, LogOut, Mail, XCircle } from "lucide-react"
import {
  saveEmail,
  emailSchema,
  signOut,
  usePurchases,
  type Account,
  type Purchase,
} from "@/lib/home/session"
import { PurchaseDialog } from "@/components/home/purchase-dialog"
import { DefaultAvatar } from "@/components/home/default-avatar"
import { cn } from "@/lib/utils"

const SAMPLE_PURCHASE: Purchase = {
  id: "a1b2c3d4-0000-0000-0000-000000000000",
  amount: 29.9,
  status: "paid",
  method: "card",
  gateway: null,
  planName: "Álbum VIP completo",
  items: [],
  transactionId: "EXEMPLO-4821",
  createdAt: "2026-05-11T14:32:00.000Z",
  paidAt: "2026-05-11T14:33:00.000Z",
  creatorName: "Marina Alves",
  creatorHandle: "marinaalves",
  creatorAvatar: "/images/home/creator-marina.png",
}

type AccountViewProps = {
  account: Account | null
  token: string | null
  ready: boolean
  onLogin: () => void
  onSignup: () => void
  onRefresh: () => void
}

const PAID = ["pago", "paid", "approved", "aprovado"]
const FAILED = ["cancelado", "canceled", "cancelled", "estornado", "refunded", "expirado", "expired", "falhou", "failed"]

export function purchaseState(status: string): "paid" | "pending" | "failed" {
  const value = status.toLowerCase()
  if (PAID.includes(value)) return "paid"
  if (FAILED.includes(value)) return "failed"
  return "pending"
}

export function formatDate(iso: string | null, withTime = false) {
  if (!iso) return "—"
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  })
}

export function StatusPill({ status }: { status: string }) {
  const state = purchaseState(status)
  const Icon = state === "paid" ? CheckCircle2 : state === "failed" ? XCircle : Clock
  const label = state === "paid" ? "Pago" : state === "failed" ? "Não concluído" : "Aguardando"
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap",
        state === "paid" && "bg-home-ink text-home-surface",
        state === "pending" && "clay-well text-home-accent-deep",
        state === "failed" && "clay-well text-home-muted",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </span>
  )
}

export function AccountView({ account, token, ready, onLogin, onSignup, onRefresh }: AccountViewProps) {
  const { data: purchases, isLoading, error } = usePurchases(account ? token : null)
  const [selected, setSelected] = useState<Purchase | null>(null)

  if (!ready) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <div className="clay-well h-40 animate-pulse" />
        <div className="clay-well h-24 animate-pulse" />
      </div>
    )
  }

  if (!account) {
    return (
      <section aria-labelledby="account-title" className="flex flex-col gap-4">
        <h1 id="account-title" className="px-1 font-display text-3xl font-extrabold">
          Conta
        </h1>
        <div className="clay-panel flex flex-col items-center gap-4 px-6 py-10 text-center">
          <span className="clay-well rounded-full p-1.5">
            <DefaultAvatar className="size-24" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-xl font-bold">Sua conta In Priv</h2>
            <p className="max-w-xs text-[15px] leading-relaxed text-pretty text-home-muted">
              Crie um @ e uma senha para ver tudo o que você comprou, com todos os detalhes.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onLogin} className="clay-key h-11 px-5 text-sm font-semibold">
              Entrar
            </button>
            <button type="button" onClick={onSignup} className="clay-orange h-11 px-5 text-sm font-bold">
              Criar conta
            </button>
          </div>
        </div>
      </section>
    )
  }

  const list = purchases ?? []

  return (
    <div className="home-stagger flex flex-col gap-6">
      <ProfilePanel account={account} onRefresh={onRefresh} />

      <section aria-labelledby="purchases-title" className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5 px-1">
          <h2 id="purchases-title" className="font-display text-xl font-bold">
            Minhas compras
          </h2>
          <p className="text-sm text-home-muted">Seus conteúdos e assinaturas, com o status de cada um.</p>
        </div>

        {isLoading && <div className="clay-well h-24 animate-pulse" aria-busy="true" />}

        {error && !isLoading && (
          <p role="alert" className="clay-well px-4 py-4 text-sm font-semibold text-home-accent-deep">
            {error.message}
          </p>
        )}

        {!isLoading && !error && list.length === 0 && (
          <p className="px-1 text-sm text-home-muted">
            Você ainda não tem compras. Veja como elas aparecem aqui:
          </p>
        )}

        <ul className="flex flex-col gap-3">
          {list.map((purchase) => (
            <li key={purchase.id}>
              <PurchaseRow purchase={purchase} onOpen={setSelected} />
            </li>
          ))}
          {!isLoading && !error && list.length === 0 && (
            <li>
              <PurchaseRow purchase={SAMPLE_PURCHASE} onOpen={setSelected} example />
            </li>
          )}
        </ul>
      </section>

      {selected && <PurchaseDialog purchase={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

type PurchaseRowProps = {
  purchase: Purchase
  onOpen: (purchase: Purchase) => void
  example?: boolean
}

function PurchaseRow({ purchase, onOpen, example = false }: PurchaseRowProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(purchase)}
      className="clay-panel home-lift flex w-full items-center gap-3 p-3 text-left active:translate-y-px"
      aria-label={`Ver detalhes de ${purchase.planName}`}
    >
      <span className="clay-well shrink-0 rounded-full p-1">
        {purchase.creatorAvatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={purchase.creatorAvatar} alt="" className="size-12 rounded-full object-cover" />
        ) : (
          <DefaultAvatar className="size-12" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-base leading-tight font-bold">{purchase.planName}</span>
        <span className="block truncate text-sm text-home-muted">
          {purchase.creatorName ?? "In Priv"} · {formatDate(purchase.createdAt)}
        </span>
        <span className="mt-1.5 flex items-center gap-2">
          <StatusPill status={purchase.status} />
          {example && (
            <span className="clay-well shrink-0 px-2 py-0.5 text-xs font-bold text-home-accent-deep">Exemplo</span>
          )}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-home-muted" aria-hidden="true" />
    </button>
  )
}

function ProfilePanel({ account, onRefresh }: { account: Account; onRefresh: () => void }) {
  const [editing, setEditing] = useState(false)
  const [email, setEmail] = useState(account.email ?? "")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (email.trim()) {
      const parsed = emailSchema.safeParse(email)
      if (!parsed.success) return setError(parsed.error.issues[0].message)
    }
    setPending(true)
    const result = await saveEmail(email)
    setPending(false)
    if (!result.ok) return setError(result.error)
    setEditing(false)
    onRefresh()
  }

  return (
    <section aria-labelledby="profile-title" className="clay-panel flex flex-col gap-5 p-5">
      <div className="flex items-center gap-4">
        <span className="clay-well shrink-0 rounded-full p-1">
          <DefaultAvatar className="size-16" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 id="profile-title" className="truncate font-display text-2xl leading-tight font-extrabold">
            @{account.username}
          </h1>
          <p className="text-sm text-home-muted">Membro desde {formatDate(account.createdAt)}</p>
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="flex flex-col gap-3" noValidate>
          <label htmlFor="profile-email" className="text-sm font-semibold">
            E-mail (opcional)
          </label>
          <div className="clay-well flex h-12 items-center px-4 focus-within:ring-2 focus-within:ring-home-accent">
            <input
              id="profile-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="voce@email.com"
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-home-muted/70"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm font-semibold text-home-accent-deep">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className="clay-orange flex h-11 items-center gap-2 px-5 text-sm font-bold">
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Salvar
            </button>
            <button type="button" onClick={() => setEditing(false)} className="clay-key h-11 px-5 text-sm font-semibold">
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="clay-well flex items-center gap-3 px-4 py-3">
          <Mail className="size-5 shrink-0 text-home-muted" aria-hidden="true" />
          <span className={cn("min-w-0 flex-1 truncate text-[15px]", !account.email && "text-home-muted")}>
            {account.email ?? "Nenhum e-mail cadastrado"}
          </span>
          <button
            type="button"
            onClick={() => {
              setEmail(account.email ?? "")
              setEditing(true)
            }}
            className="shrink-0 text-sm font-bold text-home-accent-deep"
          >
            {account.email ? "Alterar" : "Adicionar"}
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => signOut()}
        className="clay-key flex h-11 items-center justify-center gap-2 text-sm font-semibold"
      >
        <LogOut className="size-4" aria-hidden="true" />
        Sair da conta
      </button>
    </section>
  )
}
