"use client"

import { DEFAULT_WELCOME, type MembersConfig } from "@/lib/members/types"
import { ClaySwitch, Field } from "../clay"
import type { PageOption } from "./use-members-config"

type Props = {
  config: MembersConfig
  pages: PageOption[]
  onChange: (next: MembersConfig) => void
}

export function DeliveryEditor({ config, pages, onChange }: Props) {
  function toggleInApp(slug: string, on: boolean) {
    const without = config.inAppDelivery.filter((value) => value !== slug)
    onChange({ ...config, inAppDelivery: on ? [...without, slug] : without })
  }

  function setWelcome(slug: string, welcome: string) {
    onChange({ ...config, profiles: { ...config.profiles, [slug]: { welcome } } })
  }

  if (!pages.length) {
    return <p className="clay-inset p-4 text-sm text-ink/60">Nenhuma página encontrada.</p>
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-ink/60">
        Com a entrega dentro da In Priv ligada, quem compra cria usuário e senha, entra direto e vê o conteúdo na área de acessos. Desligada, a pessoa recebe o link externo de sempre.
      </p>
      {pages.map((page) => {
        const inApp = config.inAppDelivery.includes(page.slug)
        return (
          <section key={page.slug} className="clay-inset flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate font-display text-base font-bold">{page.name}</h2>
                <p className="text-xs text-ink/50">{page.slug}</p>
              </div>
              <ClaySwitch checked={inApp} onChange={(on) => toggleInApp(page.slug, on)} label={`Entregar ${page.name} dentro da In Priv`} />
            </div>
            <Field label="Mensagem de boas-vindas no chat" hint="Chega na conversa do cliente assim que a compra é vinculada.">
              {(id) => (
                <textarea
                  id={id}
                  rows={3}
                  maxLength={600}
                  value={config.profiles[page.slug]?.welcome ?? ""}
                  placeholder={DEFAULT_WELCOME}
                  onChange={(event) => setWelcome(page.slug, event.target.value)}
                  className="clay-input"
                />
              )}
            </Field>
          </section>
        )
      })}
    </div>
  )
}
