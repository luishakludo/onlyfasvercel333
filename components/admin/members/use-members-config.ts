"use client"

import { useState } from "react"
import useSWR from "swr"
import type { MembersConfig } from "@/lib/members/types"
import { adminFetcher } from "../use-admin-data"

export type PageOption = { slug: string; name: string }
type Payload = { configured: boolean; config: MembersConfig; pages: PageOption[] }

export function uid(prefix = "") {
  return `${prefix}${Math.random().toString(36).slice(2, 8)}`
}

export function useMembersConfig() {
  const { data, error: loadError, mutate, isLoading } = useSWR<Payload>("/api/admin/members/config", adminFetcher, {
    revalidateOnFocus: false,
  })
  const [draft, setDraft] = useState<MembersConfig | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [justSaved, setJustSaved] = useState(false)

  const current = draft ?? data?.config ?? null
  const dirty = Boolean(data && draft && JSON.stringify(data.config) !== JSON.stringify(draft))

  function edit(change: (config: MembersConfig) => MembersConfig) {
    if (!current) return
    setJustSaved(false)
    setError("")
    setDraft(change(current))
  }

  async function save() {
    if (!current) return
    setSaving(true)
    setError("")
    try {
      const response = await fetch("/api/admin/members/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: current }),
      })
      const body = await response.json().catch(() => null)
      if (!response.ok) throw new Error(body?.error ?? "Não foi possível salvar.")
      await mutate(data ? { ...data, config: body.config } : undefined, { revalidate: false })
      setDraft(null)
      setJustSaved(true)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar.")
    } finally {
      setSaving(false)
    }
  }

  function discard() {
    setDraft(null)
    setError("")
  }

  return {
    config: current,
    pages: data?.pages ?? [],
    configured: data?.configured ?? true,
    loading: isLoading,
    loadError: loadError instanceof Error ? loadError.message : "",
    dirty,
    saving,
    error,
    justSaved,
    edit,
    save,
    discard,
  }
}
