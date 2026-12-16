"use client"

import useSWR from "swr"
import type { MonitorConfig, MonitorSnapshot } from "@/lib/monitor/types"
import { adminFetcher } from "../use-admin-data"

const KEY = "/api/admin/monitor"

async function request<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? "Não foi possível concluir a ação.")
  return data as T
}

export function useMonitor() {
  const swr = useSWR<MonitorSnapshot>(KEY, adminFetcher, { refreshInterval: 30000, keepPreviousData: true })
  const { data, mutate } = swr

  async function saveConfig(patch: Partial<MonitorConfig>) {
    if (!data) return
    const next = { ...data.config, ...patch }
    await mutate(request<MonitorSnapshot>(KEY, "PUT", next), {
      optimisticData: { ...data, config: next },
      rollbackOnError: true,
      revalidate: false,
    })
  }

  async function runNow() {
    await mutate(request<MonitorSnapshot>(`${KEY}/run`, "POST"), { revalidate: false })
  }

  async function subscribe(subscription: PushSubscriptionJSON, label: string) {
    await request(`${KEY}/subscribe`, "POST", { subscription, label })
    await mutate()
  }

  async function unsubscribe(target: { endpoint?: string; id?: string }) {
    await request(`${KEY}/subscribe`, "DELETE", target)
    await mutate()
  }

  async function sendTest(endpoint?: string) {
    const result = await request<{ ok: boolean; delivered: number; devices: number }>(`${KEY}/test`, "POST", { endpoint })
    await mutate()
    return result
  }

  return { ...swr, saveConfig, runNow, subscribe, unsubscribe, sendTest }
}

export function formatDuration(minutes: number) {
  if (minutes < 1) return "menos de 1 min"
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours < 24) return rest ? `${hours}h ${rest}min` : `${hours}h`
  const days = Math.floor(hours / 24)
  const hoursRest = hours % 24
  return hoursRest ? `${days}d ${hoursRest}h` : `${days}d`
}
