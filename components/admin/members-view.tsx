"use client"

import { useState } from "react"
import { EXIT_CHAT_SLUGS, defaultExitChat } from "@/lib/members/types"
import { EmptyNote, ErrorNote, Segmented } from "./clay"
import { SaveBar } from "./save-bar"
import { DeliverablesEditor } from "./members/deliverables-editor"
import { DeliveryEditor } from "./members/delivery-editor"
import { ExitChatEditor } from "./members/exit-chat-editor"
import { SubscribersList } from "./members/subscribers-list"
import { UpsellEditor } from "./members/upsell-editor"
import { useMembersConfig } from "./members/use-members-config"

type Tab = "chat" | "upsell" | "delivery" | "content" | "subscribers"

export function MembersView() {
  const members = useMembersConfig()
  const [tab, setTab] = useState<Tab>("chat")
  const [chatSlug, setChatSlug] = useState<string>(EXIT_CHAT_SLUGS[0])

  const { config, pages } = members
  const chat = config ? (config.exitChats[chatSlug] ?? defaultExitChat()) : null

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="font-display text-2xl font-bold">Área de membros</h1>
        <p className="text-sm text-ink/60">Chat de saída, ofertas extras, conteúdos por plano e quem já comprou.</p>
      </header>

      {!members.configured && (
        <ErrorNote>A área de membros ainda não está ativa. Rode o arquivo scripts/membros.sql no Supabase e configure SUPABASE_SERVICE_ROLE_KEY.</ErrorNote>
      )}
      {members.loadError && <ErrorNote>{members.loadError}</ErrorNote>}

      <Segmented
        label="Seção"
        value={tab}
        onChange={setTab}
        options={[
          { value: "chat", label: "Chat de saída" },
          { value: "upsell", label: "Ofertas extras" },
          { value: "delivery", label: "Entrega" },
          { value: "content", label: "Conteúdos" },
          { value: "subscribers", label: "Assinantes" },
        ]}
      />

      {members.loading && <EmptyNote>Carregando…</EmptyNote>}

      {config && tab === "chat" && chat && (
        <div className="flex flex-col gap-4">
          <Segmented
            label="Página do chat"
            value={chatSlug}
            onChange={setChatSlug}
            options={EXIT_CHAT_SLUGS.map((slug) => ({ value: slug, label: slug }))}
          />
          <ExitChatEditor
            key={chatSlug}
            chat={chat}
            onChange={(next) => members.edit((current) => ({ ...current, exitChats: { ...current.exitChats, [chatSlug]: next } }))}
          />
        </div>
      )}

      {config && tab === "upsell" && (
        <UpsellEditor upsell={config.upsell} pages={pages} onChange={(upsell) => members.edit((current) => ({ ...current, upsell }))} />
      )}

      {config && tab === "delivery" && <DeliveryEditor config={config} pages={pages} onChange={(next) => members.edit(() => next)} />}

      {config && tab === "content" && <DeliverablesEditor pages={pages} />}
      {tab === "subscribers" && <SubscribersList />}

      {(tab === "chat" || tab === "upsell" || tab === "delivery") && (
        <SaveBar dirty={members.dirty} saving={members.saving} error={members.error} justSaved={members.justSaved} onSave={members.save} onDiscard={members.discard} />
      )}
    </div>
  )
}
