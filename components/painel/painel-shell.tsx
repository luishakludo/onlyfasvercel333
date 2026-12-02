"use client"

import { useRouter } from "next/navigation"
import { BarChart3, LogOut, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ControlPanel } from "./control-panel"
import { MetricsDashboard } from "./metrics-dashboard"

export function PainelShell() {
  const router = useRouter()

  async function logout() {
    await fetch("/api/painel/login", { method: "DELETE" }).catch(() => null)
    router.refresh()
  }

  return (
    <Tabs defaultValue="metricas" className="flex min-h-dvh flex-col gap-0">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-primary" aria-hidden="true" />
            <span className="font-semibold">Painel</span>
          </div>
          <TabsList>
            <TabsTrigger value="metricas" className="gap-2">
              <BarChart3 className="size-4" aria-hidden="true" />
              Métricas
            </TabsTrigger>
            <TabsTrigger value="controle" className="gap-2">
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Controle
            </TabsTrigger>
          </TabsList>
          <Button variant="ghost" size="sm" onClick={logout} className="gap-2">
            <LogOut className="size-4" aria-hidden="true" />
            Sair
          </Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <TabsContent value="metricas">
          <MetricsDashboard />
        </TabsContent>
        <TabsContent value="controle">
          <ControlPanel />
        </TabsContent>
      </main>
    </Tabs>
  )
}
