"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { Link2, LoaderCircle, Search, Unlink, X } from "lucide-react"
import type { AdminAccount, AdminAccountsResult } from "@/lib/members/entitlements"
import { PLANS, PLAN_LABEL, isPlan, type Plan } from "@/lib/members/types"
import { EmptyNote, ErrorNote, Field, Segmented } from "../clay"
import { adminFetcher } from "../use-admin-data"

type Filter = "all" | "none" | "linked"

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "none", label: "Sem modelo" },
  { value: "linked", label: "Com modelo" },
]

async function send(method: "POST" | "DELETE", body: Record<string, string>) {
  const response = await fetch("/api/admin/members/accounts", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error ?? "Não foi possível concluir.")
}

export function AccountsList() {
  const { data, error, mutate } = useSWR<AdminAccountsResult>("/api/admin/members/accounts", adminFetcher, { revalidateOnFocus: false })
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<Filter>("all")
  const [openId, setOpenId] = useState<string | null>(null)
  const [actionError, setActionError] = useState("")

  const accounts = data?.accounts ?? []
  const visible = useMemo(() => {
    const term = query.trim().toLowerCase().replace(/^@/, "")
    return accounts.filter((account) => {
      if (filter === "none" && account.links.length > 0) return false
      if (filter === "linked" && account.links.length === 0) return false
      if (!term) return true
      return account.username.toLowerCase().includes(term) || (account.email ?? "").toLowerCase().includes(term)
    })
  }, [accounts, query, filter])

  if (error) return <ErrorNote>{error instanceof Error ? error.message : "Não foi possível carregar."}</ErrorNote>
  if (!data) return <p className="clay-inset p-4 text-sm text-ink/60">Carregando contas…</p>

  const withoutModel = accounts.filter((account) => account.links.length === 0).length

  async function unlink(account: AdminAccount, slug: string, name: string) {
    if (!window.confirm(`Tirar o acesso de @${account.username} a ${name}?`)) return
    setActionError("")
    try {
      await send("DELETE", { accountId: account.id, pageSlug: slug })
      await mutate()
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Não foi possível concluir.")
    }
  }

  return (
    <section aria-labelledby="accounts-title" className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h2 id="accounts-title" className="font-display text-xl font-bold">
          Contas criadas
        </h2>
        <p className="text-sm text-ink/60">
          {accounts.length} {accounts.length === 1 ? "conta" : "contas"} no total, {withoutModel} sem modelo vinculada.
        </p>
      </header>

      {!data.complete ? (
        <p role="status" className="rounded-2xl bg-amber-100/70 px-4 py-3 text-sm font-medium text-amber-950">
          Por enquanto só aparecem contas que já têm compra. Para listar todas, rode o arquivo scripts/admin-contas.sql no SQL Editor do Supabase.
        </p>
      ) : null}
      {actionError ? <ErrorNote>{actionError}</ErrorNote> : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/45" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por @usuário ou e-mail"
            aria-label="Buscar conta"
            className="clay-input w-full pl-9"
          />
        </div>
        <Segmented label="Filtrar contas" value={filter} options={FILTERS} onChange={setFilter} />
      </div>

      {visible.length === 0 ? (
        <EmptyNote>{accounts.length === 0 ? "Ainda não há contas criadas." : "Nenhuma conta encontrada com esse filtro."}</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((account) => (
            <AccountRow
              key={account.id}
              account={account}
              pages={data.pages}
              open={openId === account.id}
              onToggle={() => setOpenId(openId === account.id ? null : account.id)}
              onUnlink={unlink}
              onLinked={async () => {
                setOpenId(null)
                await mutate()
              }}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function AccountRow({
  account,
  pages,
  open,
  onToggle,
  onUnlink,
  onLinked,
}: {
  account: AdminAccount
  pages: AdminAccountsResult["pages"]
  open: boolean
  onToggle: () => void
  onUnlink: (account: AdminAccount, slug: string, name: string) => void
  onLinked: () => Promise<void>
}) {
  return (
    <li className="clay-inset flex flex-col gap-3 px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">@{account.username}</p>
          <p className="truncate text-sm text-ink/55">
            {account.email ?? "Sem e-mail"} · criada em {new Date(account.createdAt).toLocaleDateString("pt-BR")}
          </p>
        </div>
        <button type="button" onClick={onToggle} aria-expanded={open} className="clay-btn-soft">
          {open ? <X className="size-4" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
          {open ? "Fechar" : "Vincular a modelo"}
        </button>
      </div>

      {account.links.length === 0 ? (
        <p className="text-sm font-medium text-ink/55">Sem modelo vinculada.</p>
      ) : (
        <ul className="flex flex-wrap gap-2" aria-label={`Modelos de @${account.username}`}>
          {account.links.map((link) => (
            <li key={link.pageSlug} className={`clay-pill gap-2 py-1 ${link.manual ? "clay-pill-honey" : "clay-pill-jade"}`}>
              <span className={link.status === "canceled" ? "line-through opacity-60" : ""}>
                {link.modelName} · {isPlan(link.plan) ? PLAN_LABEL[link.plan] : link.plan}
                {link.manual ? " · manual" : ""}
              </span>
              <button
                type="button"
                onClick={() => onUnlink(account, link.pageSlug, link.modelName)}
                aria-label={`Tirar acesso de ${link.modelName}`}
                className="rounded-full p-0.5 text-ink/55 hover:text-ink"
              >
                <Unlink className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {open ? <LinkForm account={account} pages={pages} onLinked={onLinked} /> : null}
    </li>
  )
}

function LinkForm({ account, pages, onLinked }: { account: AdminAccount; pages: AdminAccountsResult["pages"]; onLinked: () => Promise<void> }) {
  const [slug, setSlug] = useState("")
  const [plan, setPlan] = useState<Plan>("vip")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  async function submit() {
    setSaving(true)
    setError("")
    try {
      await send("POST", { accountId: account.id, pageSlug: slug, plan })
      await onLinked()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível concluir.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-ink/10 pt-3">
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Modelo">
          {(id) => (
            <select id={id} value={slug} onChange={(event) => setSlug(event.target.value)} className="clay-input">
              <option value="">Escolha a modelo</option>
              {pages.map((page) => (
                <option key={page.slug} value={page.slug}>
                  {page.name}
                  {page.handle ? ` (${page.handle})` : ""}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Plano">
          {(id) => (
            <select id={id} value={plan} onChange={(event) => setPlan(event.target.value as Plan)} className="clay-input">
              {PLANS.map((item) => (
                <option key={item} value={item}>
                  {PLAN_LABEL[item]}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <div className="flex justify-end">
        <button type="button" onClick={submit} disabled={saving || !slug} className="clay-btn">
          {saving ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
          Vincular
        </button>
      </div>
    </div>
  )
}
