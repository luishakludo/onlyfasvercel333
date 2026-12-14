"use client"

import { useEffect, useState } from "react"
import { FileText, Shuffle } from "lucide-react"
import { ErrorNote, Segmented } from "./clay"
import { PagesPanel } from "./pages-control"
import { RedirectorsPanel } from "./redirectors-control"
import { SaveBar } from "./save-bar"
import { useConfigEditor } from "./use-config-editor"

type Tab = "pages" | "links"

export function ControlView() {
  const editor = useConfigEditor()
  const { draft, setDraft } = editor
  const [tab, setTab] = useState<Tab>("pages")
  const [justSaved, setJustSaved] = useState(false)

  useEffect(() => {
    if (!editor.savedAt) return
    setJustSaved(true)
    const timer = setTimeout(() => setJustSaved(false), 4000)
    return () => clearTimeout(timer)
  }, [editor.savedAt])

  if (editor.loadError) return <ErrorNote>{editor.loadError.message}</ErrorNote>

  const activePages = draft?.pages.filter((page) => page.active).length ?? 0
  const activeLinks = draft?.redirectors.filter((item) => item.active).length ?? 0

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-display hidden text-3xl font-bold lg:block">Controle</h2>
        <p className="text-sm text-ink/60 text-pretty lg:mt-1">
          Páginas de venda e links num lugar só. Mexa no que quiser e toque em Salvar uma única vez.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <SummaryCard icon={FileText} label="Páginas no ar" value={draft ? `${activePages} de ${draft.pages.length}` : "—"} />
        <SummaryCard icon={Shuffle} label="Links ativos" value={draft ? `${activeLinks} de ${draft.redirectors.length}` : "—"} />
      </div>

      <Segmented
        label="O que controlar"
        value={tab}
        onChange={setTab}
        options={[
          { value: "pages", label: "Páginas de venda" },
          { value: "links", label: "Links" },
        ]}
      />

      {!draft ? (
        <div className="clay-inset h-48 animate-pulse" />
      ) : tab === "pages" ? (
        <PagesPanel
          pages={draft.pages}
          otherSlugs={draft.redirectors.map((item) => item.slug)}
          onChange={(pages) => setDraft({ ...draft, pages })}
        />
      ) : (
        <RedirectorsPanel
          redirectors={draft.redirectors}
          pages={draft.pages}
          onChange={(redirectors) => setDraft({ ...draft, redirectors })}
        />
      )}

      <SaveBar
        dirty={editor.dirty}
        saving={editor.saving}
        error={editor.saveError}
        justSaved={justSaved}
        onSave={editor.save}
        onDiscard={editor.discard}
      />
    </div>
  )
}

function SummaryCard({ icon: Icon, label, value }: { icon: typeof FileText; label: string; value: string }) {
  return (
    <div className="clay flex items-center gap-3 p-3 sm:p-4">
      <span className="clay-chip shrink-0">
        <Icon className="size-[18px] text-jade" aria-hidden="true" />
      </span>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-sm text-ink/60">{label}</p>
        <p className="font-display text-lg font-bold tabular-nums">{value}</p>
      </div>
    </div>
  )
}
