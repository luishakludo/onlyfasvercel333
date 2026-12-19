"use client"

import { useEffect, useState } from "react"
import type { AdminConfig } from "@/lib/admin/types"
import { adminFetcher, useAdminConfig } from "./use-admin-data"

export type ControlDraft = Pick<AdminConfig, "pages" | "redirectors">

function pick(config: AdminConfig): ControlDraft {
  return structuredClone({ pages: config.pages, redirectors: config.redirectors })
}

export function useConfigEditor() {
  const { data, error, isLoading, mutate } = useAdminConfig()
  const [draft, setDraft] = useState<ControlDraft | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")
  const [savedAt, setSavedAt] = useState<number | null>(null)

  useEffect(() => {
    if (data && draft === null) setDraft(pick(data))
  }, [data, draft])

  const dirty = Boolean(data && draft && JSON.stringify(pick(data)) !== JSON.stringify(draft))

  function discard() {
    if (data) setDraft(pick(data))
    setSaveError("")
  }

  async function save(override?: ControlDraft) {
    const toSave = override ?? draft
    if (!toSave) return
    setSaving(true)
    setSaveError("")
    try {
      const latest = await adminFetcher<AdminConfig>("/api/admin/config")
      const res = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...latest, ...toSave }),
      })
      const body = await res.json().catch(() => null)
      if (!res.ok) {
        setSaveError(body?.error ?? "Não foi possível salvar.")
        return
      }
      await mutate(body as AdminConfig, { revalidate: false })
      setDraft(pick(body as AdminConfig))
      setSavedAt(Date.now())
    } catch (caught) {
      setSaveError(caught instanceof Error ? caught.message : "Não foi possível salvar.")
    } finally {
      setSaving(false)
    }
  }

  return { draft, setDraft, dirty, saving, saveError, savedAt, loadError: error, isLoading, save, discard }
}
