"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  BellRing,
  ChartColumn,
  CircleDollarSign,
  LayoutDashboard,
  LogOut,
  Smartphone,
  SlidersHorizontal,
  Users,
} from "lucide-react"
import { cn } from "@/lib/utils"

type NavItem = { href: string; label: string; short: string; icon: typeof LayoutDashboard; dock?: boolean }

const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Painel",
    items: [
      { href: "/admin", label: "Visão geral", short: "Geral", icon: LayoutDashboard },
      { href: "/admin/metricas", label: "Métricas", short: "Métricas", icon: ChartColumn },
      { href: "/admin/faturamento", label: "Faturamento", short: "Faturamento", icon: CircleDollarSign },
      { href: "/admin/controle", label: "Controle", short: "Controle", icon: SlidersHorizontal },
      { href: "/admin/membros", label: "Área de membros", short: "Membros", icon: Users, dock: false },
    ],
  },
  {
    group: "Alertas",
    items: [
      { href: "/admin/monitoramento", label: "Monitoramento", short: "Alertas", icon: BellRing },
      { href: "/admin/aplicativo", label: "App e notificações", short: "App", icon: Smartphone, dock: false },
    ],
  },
]

const ALL_ITEMS = NAV.flatMap((section) => section.items)
const DOCK_ITEMS = ALL_ITEMS.filter((item) => item.dock !== false)

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href)
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const current = ALL_ITEMS.find((item) => isActive(pathname, item.href))

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" })
    router.refresh()
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1280px] gap-6 px-4 pt-4 lg:px-6 lg:py-6">
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="clay sticky top-6 flex max-h-[calc(100dvh-3rem)] flex-col gap-6 overflow-y-auto p-5">
          <div className="flex items-center gap-3">
            <span className="clay-chip">
              <span className="font-display text-lg font-bold text-jade">A</span>
            </span>
            <div className="leading-tight">
              <p className="font-display text-lg font-bold">Admin</p>
              <p className="text-sm text-ink/55">Controle do site</p>
            </div>
          </div>

          <nav aria-label="Principal" className="flex flex-col gap-5">
            {NAV.map((section) => (
              <div key={section.group} className="flex flex-col gap-1.5">
                <p className="px-2 text-sm font-semibold text-ink/50">{section.group}</p>
                {section.items.map((item) => {
                  const active = isActive(pathname, item.href)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold transition-colors",
                        active ? "clay-inset text-jade" : "text-ink/70 hover:bg-ink/5",
                      )}
                    >
                      <item.icon className="size-[18px]" aria-hidden="true" />
                      {item.label}
                    </Link>
                  )
                })}
              </div>
            ))}
          </nav>

          <button type="button" onClick={logout} className="clay-btn-soft mt-2 w-full">
            <LogOut className="size-4" aria-hidden="true" />
            Sair
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-5 pb-32 lg:pb-10">
        <header className="flex items-center justify-between gap-3 lg:hidden">
          <div className="flex items-center gap-3">
            <span className="clay-chip">
              <span className="font-display text-lg font-bold text-jade">A</span>
            </span>
            <h1 className="font-display text-xl font-bold">{current?.label ?? "Admin"}</h1>
          </div>
          <button type="button" onClick={logout} aria-label="Sair" className="clay-btn-soft clay-btn-icon">
            <LogOut className="size-4" aria-hidden="true" />
          </button>
        </header>

        <main className="flex min-w-0 flex-col gap-5">{children}</main>
      </div>

      <nav
        aria-label="Principal"
        className="clay-dock fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md items-stretch justify-between gap-1 p-1.5 lg:hidden"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        {DOCK_ITEMS.map((item) => {
          const active = isActive(pathname, item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-[18px] text-xs font-semibold transition-colors",
                active ? "clay-inset text-jade" : "text-ink/60",
              )}
            >
              <item.icon className="size-5" aria-hidden="true" />
              {item.short}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
