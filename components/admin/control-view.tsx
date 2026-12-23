"use client"

import { useEffect, useState } from "react"
import { Plus } from "lucide-react"
import type { OfferKey, OfferPrice, Redirector, SalesPage } from "@/lib/admin/types"
import { EmptyNote, ErrorNote } from "./clay"
import { PageEditor, PageTile, NewPageForm } from "./pages-control"
import { Overlay, Rail, Section } from "./rail"
import { InternalPaths, LinkEditor, LinkTile, NewRedirectorForm } from "./redirectors-control"
import { SaveBar } from "./save-bar"
import { useConfigEditor } from "./use-config-editor"

type Editing = { kind: "page"; slug: string } | { kind: "link"; slug: string } | { kind: "new-page" } | { kind: "new-link" } | null

export function ControlView() {
  const editor = useConfigEditor()
  const { draft, setDraft } = editor
  const [editing, setEditing] = useState<Editing>(null)
  const [justSaved, setJustSaved] = useState(false)

  useEffect(() => {
    if (!editor.savedAt) return
    setJustSaved(true)
    const timer = setTimeout(() => setJustSaved(false), 4000)
    return () => clearTimeout(timer)
  }, [editor.savedAt])

  if (editor.loadError) return <ErrorNote>{editor.loadError.message}</ErrorNote>

  const pages = draft?.pages ?? []
  const redirectors = draft?.redirectors ?? []
  const activePages = pages.filter((page) => page.active).length
  const activeLinks = redirectors.filter((item) => item.active).length

  const setPages = (next: SalesPage[]) => draft && setDraft({ ...draft, pages: next })
  const setRedirectors = (next: Redirector[]) => draft && setDraft({ ...draft, redirectors: next })

  const updatePage = (slug: string, patch: Partial<SalesPage>) =>
    setPages(pages.map((page) => (page.slug === slug ? { ...page, ...patch } : page)))
  const updatePrice = (slug: string, offer: OfferKey, patch: Partial<OfferPrice>) =>
    setPages(
      pages.map((page) =>
        page.slug === slug ? { ...page, prices: { ...page.prices, [offer]: { ...page.prices[offer], ...patch } } } : page,
      ),
    )
  const updateLink = (slug: string, patch: Partial<Redirector>) =>
    setRedirectors(redirectors.map((item) => (item.slug === slug ? { ...item, ...patch } : item)))

  const close = () => setEditing(null)
  const page = editing?.kind === "page" ? pages.find((item) => item.slug === editing.slug) : undefined
  const link = editing?.kind === "link" ? redirectors.find((item) => item.slug === editing.slug) : undefined

  const overlayTitle =
    editing?.kind === "new-page" ? "Nova página de venda"
    : editing?.kind === "new-link" ? "Novo link"
    : page?.name ?? link?.name ?? "Editar"
  const overlaySubtitle = editing?.kind === "page" ? "Página de venda" : editing?.kind === "link" ? "Link de entrada" : undefined

  return (
    <div className="flex flex-col gap-7">
      <div>
        <h2 className="font-display hidden text-3xl font-bold lg:block">Controle</h2>
        <p className="text-sm text-ink/60 text-pretty lg:mt-1">
          Ligue e desligue com o botão de cada cartão. Toque no cartão para editar. Depois é só salvar uma vez.
        </p>
      </div>

      <InternalPaths pages={pages} />

      <Section
        title="Páginas de venda"
        description={draft ? `${activePages} de ${pages.length} no ar` : undefined}
        action={
          <button type="button" onClick={() => setEditing({ kind: "new-page" })} className="clay-btn shrink-0">
            <Plus className="size-4" aria-hidden="true" />
            Criar página
          </button>
        }
      >
        {!draft ? (
          <div className="clay-inset h-56 animate-pulse" />
        ) : pages.length === 0 ? (
          <EmptyNote>Nenhuma página cadastrada.</EmptyNote>
        ) : (
          <Rail label="Páginas de venda">
            {pages.map((item) => (
              <PageTile
                key={item.slug}
                page={item}
                onOpen={() => setEditing({ kind: "page", slug: item.slug })}
                onToggle={(active) => updatePage(item.slug, { active })}
              />
            ))}
          </Rail>
        )}
      </Section>

      <Section
        title="Links de entrada"
        description={draft ? `${activeLinks} de ${redirectors.length} ativos` : undefined}
        action={
          <button type="button" onClick={() => setEditing({ kind: "new-link" })} className="clay-btn shrink-0">
            <Plus className="size-4" aria-hidden="true" />
            Criar link
          </button>
        }
      >
        {!draft ? (
          <div className="clay-inset h-32 animate-pulse" />
        ) : redirectors.length === 0 ? (
          <EmptyNote>Nenhum link cadastrado.</EmptyNote>
        ) : (
          <Rail label="Links de entrada">
            {redirectors.map((item) => (
              <LinkTile
                key={item.slug}
                item={item}
                onOpen={() => setEditing({ kind: "link", slug: item.slug })}
                onToggle={(active) => updateLink(item.slug, { active })}
              />
            ))}
          </Rail>
        )}
      </Section>

      <Overlay
        open={editing !== null && (editing.kind.startsWith("new") || Boolean(page) || Boolean(link))}
        title={overlayTitle}
        subtitle={overlaySubtitle}
        onClose={close}
        footer={
          editing?.kind === "page" || editing?.kind === "link" ? (
            <button
              type="button"
              disabled={editor.saving}
              onClick={() => {
                if (editor.dirty) void editor.save()
                close()
              }}
              className="clay-btn w-full"
            >
              {editor.dirty ? "Salvar e fechar" : "Pronto"}
            </button>
          ) : undefined
        }
      >
        {editing?.kind === "new-page" ? (
          <NewPageForm
            basePages={pages}
            usedSlugs={new Set([...pages.map((item) => item.slug), ...redirectors.map((item) => item.slug)])}
            onCancel={close}
            onAdd={(created) => {
              if (!draft) return
              const next = { ...draft, pages: [...pages, created] }
              setDraft(next)
              setEditing({ kind: "page", slug: created.slug })
              void editor.save(next)
            }}
          />
        ) : null}
        {editing?.kind === "new-link" ? (
          <NewRedirectorForm
            usedSlugs={new Set([...pages.map((item) => item.slug), ...redirectors.map((item) => item.slug)])}
            onCancel={close}
            onAdd={(created) => {
              if (!draft) return
              const next = { ...draft, redirectors: [...redirectors, created] }
              setDraft(next)
              setEditing({ kind: "link", slug: created.slug })
              void editor.save(next)
            }}
          />
        ) : null}
        {page ? (
          <PageEditor
            key={page.slug}
            page={page}
            onChange={(patch) => updatePage(page.slug, patch)}
            onPrice={(offer, patch) => updatePrice(page.slug, offer, patch)}
            onRemove={() => {
              setPages(pages.filter((item) => item.slug !== page.slug))
              close()
            }}
          />
        ) : null}
        {link ? (
          <LinkEditor
            key={link.slug}
            item={link}
            onChange={(patch) => updateLink(link.slug, patch)}
            onRemove={() => {
              setRedirectors(redirectors.filter((item) => item.slug !== link.slug))
              close()
            }}
          />
        ) : null}
      </Overlay>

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
