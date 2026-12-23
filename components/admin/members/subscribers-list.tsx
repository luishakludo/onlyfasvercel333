"use client"

import useSWR from "swr"
import type { AdminSubscriber } from "@/lib/members/entitlements"
import { PLAN_LABEL, isPlan } from "@/lib/members/types"
import { EmptyNote, ErrorNote } from "../clay"
import { adminFetcher } from "../use-admin-data"

const STATUS_LABEL: Record<AdminSubscriber["status"], string> = {
  active: "Ativa",
  canceling: "Cancelando",
  canceled: "Cancelada",
}

function amount(item: AdminSubscriber) {
  if (item.amount == null || !item.currency) return "—"
  try {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: item.currency.toUpperCase() }).format(item.amount / 100)
  } catch {
    return `${(item.amount / 100).toFixed(2)} ${item.currency.toUpperCase()}`
  }
}

export function SubscribersList({ pageSlug }: { pageSlug?: string }) {
  const { data, error } = useSWR<{ subscribers: AdminSubscriber[] }>(
    pageSlug ? `/api/admin/members/subscribers?page=${encodeURIComponent(pageSlug)}` : "/api/admin/members/subscribers",
    adminFetcher,
    { revalidateOnFocus: false },
  )

  if (error) return <ErrorNote>{error instanceof Error ? error.message : "Não foi possível carregar."}</ErrorNote>
  const items = data?.subscribers ?? []
  if (data && items.length === 0) return <EmptyNote>Ainda não há compras vinculadas à área de membros.</EmptyNote>

  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.id} className="clay-inset flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-semibold">{item.username ? `@${item.username}` : "Compra ainda sem conta"}</p>
            <p className="text-sm text-ink/55">
              {item.pageSlug} · {isPlan(item.plan) ? PLAN_LABEL[item.plan] : item.plan} · {new Date(item.createdAt).toLocaleDateString("pt-BR")}
            </p>
          </div>
          <div className="text-right">
            <p className="font-semibold">{amount(item)}</p>
            <p className="text-sm text-ink/55">{STATUS_LABEL[item.status]}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
