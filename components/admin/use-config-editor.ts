"use client"

import { useEffect, useState } from "react"
import type { AdminConfig } from "@/lib/admin/types"
import { adminFetcher, useAdminConfig } from "./use-admin-data"

type Part = "pages" | "redirectors"

export function useConfigEditor<K extends Part>(part: K) {
  const { data, error, isLoading, mutate } = useAdminConfig()
  const [draft, setDraft] = useState<AdminConfig[K] | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")
  const [savedAt, setSavedAt] = useState<number | null>(null)

  useEffect(() => {
    if (data && draft === null) setDraft(structuredClone(data[part]))
  }, [data, draft, part])

  const dirty = Boolean(data && draft && JSON.stringify(data[part]) !== JSON.stringify(draft))

  function discard() {
    if (data) setDraft(structuredClone(data[part]))
    setSaveError("")
  }

  async function save() {
    if (!draft) return
    setSaving(true)
    setSaveError("")
    try {
      const latest = await adminFetcher<AdminConfig>("/api/admin/config")
      const res = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...latest, [part]: draft }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok) {
        setSaveError(body?.error ?? "Não foi possível salvar.")
        return
      }
      await mutate(body as AdminConfig, { revalidate: false })
      setDraft(structuredClone((body as AdminConfig)[part]))
      setSavedAt(Date.now())
    } catch (caught) {
      setSaveError(caught instanceof Error ? caught.message : "Não foi possível salvar.")
    } finally {
      setSaving(false)
    }
  }

  return { config: data, draft, setDraft, dirty, saving, saveError, savedAt, loadError: error, isLoading, save, discard }
}
