"use client"

import { Check, LoaderCircle, Save, Undo2 } from "lucide-react"
import { ErrorNote } from "./clay"

export function SaveBar({
  dirty,
  saving,
  error,
  justSaved,
  onSave,
  onDiscard,
}: {
  dirty: boolean
  saving: boolean
  error: string
  justSaved: boolean
  onSave: () => void
  onDiscard: () => void
}) {
  if (!dirty && !error && !justSaved) return null

  return (
    <div className="clay sticky bottom-24 z-30 flex flex-col gap-3 p-3 sm:p-4 lg:bottom-6" role="status" aria-live="polite">
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      {dirty ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-ink/75">Você tem alterações que ainda não foram salvas.</p>
          <div className="flex gap-2">
            <button type="button" onClick={onDiscard} disabled={saving} className="clay-btn-soft">
              <Undo2 className="size-4" aria-hidden="true" />
              Descartar
            </button>
            <button type="button" onClick={onSave} disabled={saving} className="clay-btn">
              {saving ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
              Salvar
            </button>
          </div>
        </div>
      ) : justSaved ? (
        <p className="flex items-center gap-2 text-sm font-semibold text-jade">
          <Check className="size-4" aria-hidden="true" />
          Alterações salvas. Já estão valendo no site.
        </p>
      ) : null}
    </div>
  )
}
