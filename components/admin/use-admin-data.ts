"use client"

import useSWR from "swr"
import type { AdminConfig, MetricsResponse, Period } from "@/lib/admin/types"

export async function adminFetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? "Não foi possível carregar.")
  return data as T
}

export function useMetrics(period: Period, target = "all") {
  const params = new URLSearchParams({ range: period.range, target })
  if (period.range === "custom") {
    if (period.from) params.set("from", period.from)
    if (period.to) params.set("to", period.to)
  }
  return useSWR<MetricsResponse>(`/api/admin/metrics?${params.toString()}`, adminFetcher, {
    refreshInterval: 30000,
    keepPreviousData: true,
  })
}

export function useAdminConfig() {
  return useSWR<AdminConfig>("/api/admin/config", adminFetcher, { revalidateOnFocus: false })
}
