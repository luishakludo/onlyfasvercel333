"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { SignOut, SlidersHorizontal, SquaresFour } from "@phosphor-icons/react"
import { ControlPanel } from "./control-panel"
import { MetricsDashboard } from "./metrics-dashboard"

type Tab = "metricas" | "controle"

const NAV = [
  { id: "metricas" as const, label: "Visão geral", icon: SquaresFour },
  { id: "controle" as const, label: "Controle", icon: SlidersHorizontal },
]

export function PainelShell() {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>("metricas")

  async function logout() {
    await fetch("/api/painel/login", { method: "DELETE" }).catch(() => null)
    router.refresh()
  }

  const current = NAV.find((item) => item.id === tab)

  return (
    <div className="flex min-h-dvh">
      <aside className="analytics-sidebar sticky top-0 hidden h-dvh w-[238px] shrink-0 flex-col px-4 py-5 lg:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="analytics-logo">K</div>
          <div>
            <p className="text-[15px] font-bold tracking-tight">Kane Analytics</p>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#71809a]">Control center</p>
          </div>
        </div>
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8c9ab0]">Workspace</p>
        <nav className="flex flex-col gap-1" aria-label="Seções do painel">
          {NAV.map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-current={active ? "page" : undefined}
                className={`analytics-nav w-full text-left ${active ? "analytics-nav-active" : ""}`}
              >
                <item.icon weight={active ? "fill" : "regular"} />
                {item.label}
              </button>
            )
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-1 border-t border-[#e7edf5] pt-4">
          <button type="button" onClick={logout} className="analytics-nav w-full text-left">
            <SignOut />
            Sair
          </button>
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#f5f8fc] p-3">
            <div className="flex size-9 items-center justify-center rounded-full bg-[#10233f] text-sm font-bold text-[#ffffff]">AD</div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold">Administrador</p>
              <p className="truncate text-[10px] text-[#8390a4]">Acesso total</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="analytics-header flex items-center justify-between px-5 py-4 lg:px-9">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="analytics-logo size-9 text-sm">K</div>
            <span className="font-bold">Kane Analytics</span>
          </div>
          <div className="hidden text-sm text-[#8390a4] lg:block">
            Centro de controle <span className="mx-2">/</span>
            <span className="font-semibold text-[#10233f]">{current?.label}</span>
          </div>
          <button type="button" onClick={logout} className="analytics-period lg:hidden">
            Sair
          </button>
        </header>

        <nav
          className="flex gap-1 overflow-x-auto border-b border-[#e7edf5] px-4 py-2 lg:hidden"
          aria-label="Seções do painel"
        >
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold ${
                tab === item.id ? "bg-[#eaf2ff] text-[#1769e0]" : "text-[#71809a]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-9 lg:py-8">
          <div hidden={tab !== "metricas"}>
            <MetricsDashboard />
          </div>
          <div hidden={tab !== "controle"}>
            <ControlPanel />
          </div>
        </main>
      </div>
    </div>
  )
}
