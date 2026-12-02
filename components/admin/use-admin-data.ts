"use client"

import useSWR from "swr"
import type { AdminConfig, MetricsRange, MetricsResponse } from "@/lib/admin/types"

export async function adminFetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? "Não foi possível carregar.")
  return data as T
}

export function useMetrics(range: MetricsRange, target = "all") {
  return useSWR<MetricsResponse>(
    `/api/admin/metrics?range=${range}&target=${encodeURIComponent(target)}`,
    adminFetcher,
    { refreshInterval: 30000, keepPreviousData: true },
  )
}

export function useAdminConfig() {
  return useSWR<AdminConfig>("/api/admin/config", adminFetcher, { revalidateOnFocus: false })
}
