"use client"

import { Plus, Trash2 } from "lucide-react"
import type { ChatMessage, ChatReply, ChatStep, ExitChatConfig } from "@/lib/members/types"
import { ClaySwitch, Field, Segmented } from "../clay"
import { uid } from "./use-members-config"

function StepSelect({ id, value, steps, onChange }: { id: string; value: string; steps: ChatStep[]; onChange: (next: string) => void }) {
  return (
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="clay-input">
      <option value="">Nenhum (encerra a conversa)</option>
      {steps.map((step) => (
        <option key={step.id} value={step.id}>
          {step.name || step.id}
        </option>
      ))}
    </select>
  )
}

function MessageEditor({ message, onChange, onRemove }: { message: ChatMessage; onChange: (next: ChatMessage) => void; onRemove: () => void }) {
  const set = (patch: Partial<ChatMessage>) => onChange({ ...message, ...patch })
  return (
    <div className="clay-inset flex flex-col gap-3 p-3">
      <div className="flex items-center justify-between gap-3">
        <Segmented
          label="Tipo da mensagem"
          value={message.kind}
          onChange={(kind) => set({ kind })}
          options={[
            { value: "text", label: "Texto" },
            { value: "offer", label: "Oferta" },
          ]}
        />
        <button type="button" onClick={onRemove} className="clay-btn-icon" aria-label="Remover mensagem">
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>
      <Field label={message.kind === "offer" ? "Texto acima da oferta" : "Mensagem"}>
        {(id) => <textarea id={id} rows={2} maxLength={600} value={message.text} onChange={(event) => set({ text: event.target.value })} className="clay-input" />}
      </Field>
      {message.kind === "offer" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Título da oferta">{(id) => <input id={id} value={message.title} onChange={(event) => set({ title: event.target.value })} className="clay-input" />}</Field>
          <Field label="Preço exibido" hint="Texto livre, ex.: $5.00">
            {(id) => <input id={id} value={message.price} onChange={(event) => set({ price: event.target.value })} className="clay-input" />}
          </Field>
          <Field label="Texto do botão">{(id) => <input id={id} value={message.buttonLabel} onChange={(event) => set({ buttonLabel: event.target.value })} className="clay-input" />}</Field>
          <Field label="Link do botão" hint="Vazio fecha o chat e volta para a página.">
            {(id) => <input id={id} value={message.url} onChange={(event) => set({ url: event.target.value })} className="clay-input" placeholder="https://" />}
          </Field>
          <Field label="Imagem (URL)" className="sm:col-span-2">
            {(id) => <input id={id} value={message.image} onChange={(event) => set({ image: event.target.value })} className="clay-input" placeholder="https://" />}
          </Field>
        </div>
      )}
    </div>
  )
}

function ReplyEditor({ reply, steps, onChange, onRemove }: { reply: ChatReply; steps: ChatStep[]; onChange: (next: ChatReply) => void; onRemove: () => void }) {
  return (
    <div className="clay-inset grid gap-3 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <Field label="Botão de resposta">
        {(id) => <input id={id} value={reply.label} maxLength={80} onChange={(event) => onChange({ ...reply, label: event.target.value })} className="clay-input" />}
      </Field>
      <Field label="Vai para o passo">{(id) => <StepSelect id={id} value={reply.next} steps={steps} onChange={(next) => onChange({ ...reply, next })} />}</Field>
      <button type="button" onClick={onRemove} className="clay-btn-icon" aria-label="Remover resposta">
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
      <Field label="Palavras que também ativam esta resposta" hint="Separe por vírgula. Vale para o que o visitante digitar." className="sm:col-span-3">
        {(id) => (
          <input
            id={id}
            defaultValue={reply.keywords.join(", ")}
            onBlur={(event) =>
              onChange({
                ...reply,
                keywords: event.target.value
                  .split(",")
                  .map((word) => word.trim())
                  .filter(Boolean)
                  .slice(0, 30),
              })
            }
            className="clay-input"
          />
        )}
      </Field>
    </div>
  )
}

function StepEditor({ step, steps, onChange, onRemove }: { step: ChatStep; steps: ChatStep[]; onChange: (next: ChatStep) => void; onRemove: () => void }) {
  const set = (patch: Partial<ChatStep>) => onChange({ ...step, ...patch })
  return (
    <section className="clay flex flex-col gap-4 p-4">
      <div className="flex items-end gap-3">
        <Field label="Nome do passo" className="flex-1" hint={`Identificador: ${step.id}`}>
          {(id) => <input id={id} value={step.name} maxLength={80} onChange={(event) => set({ name: event.target.value })} className="clay-input" />}
        </Field>
        <button type="button" onClick={onRemove} className="clay-btn-icon" aria-label="Remover passo">
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold text-ink/75">Mensagens do atendente</p>
        {step.messages.map((message, index) => (
          <MessageEditor
            key={message.id}
            message={message}
            onChange={(next) => set({ messages: step.messages.map((item, at) => (at === index ? next : item)) })}
            onRemove={() => set({ messages: step.messages.filter((_, at) => at !== index) })}
          />
        ))}
        {step.messages.length < 12 && (
          <button
            type="button"
            className="clay-btn-soft self-start"
            onClick={() =>
              set({ messages: [...step.messages, { id: uid("m"), kind: "text", text: "", title: "", price: "", image: "", buttonLabel: "", url: "" }] })
            }
          >
            <Plus className="size-4" aria-hidden="true" />
            Adicionar mensagem
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold text-ink/75">Respostas que o visitante pode escolher</p>
        {step.replies.map((reply, index) => (
          <ReplyEditor
            key={reply.id}
            reply={reply}
            steps={steps}
            onChange={(next) => set({ replies: step.replies.map((item, at) => (at === index ? next : item)) })}
            onRemove={() => set({ replies: step.replies.filter((_, at) => at !== index) })}
          />
        ))}
        {step.replies.length < 8 && (
          <button
            type="button"
            className="clay-btn-soft self-start"
            onClick={() => set({ replies: [...step.replies, { id: uid("r"), label: "", keywords: [], next: "" }] })}
          >
            <Plus className="size-4" aria-hidden="true" />
            Adicionar resposta
          </button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Se digitar algo que não reconheço" hint="Passo para onde a conversa segue.">
          {(id) => <StepSelect id={id} value={step.fallbackNext} steps={steps} onChange={(next) => set({ fallbackNext: next })} />}
        </Field>
        <Field label="Se voltar a este passo de novo" hint="Evita repetir as mesmas mensagens.">
          {(id) => <StepSelect id={id} value={step.revisitNext} steps={steps} onChange={(next) => set({ revisitNext: next })} />}
        </Field>
      </div>
    </section>
  )
}

export function ExitChatEditor({ chat, onChange }: { chat: ExitChatConfig; onChange: (next: ExitChatConfig) => void }) {
  const set = (patch: Partial<ExitChatConfig>) => onChange({ ...chat, ...patch })

  return (
    <div className="flex flex-col gap-4">
      <section className="clay flex flex-col gap-4 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Chat de saída ligado</p>
            <p className="text-sm text-ink/55">Abre quando o visitante tenta sair da página. Desligado, volta a oferta antiga.</p>
          </div>
          <ClaySwitch checked={chat.enabled} onChange={(enabled) => set({ enabled })} label="Ligar chat de saída" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome do atendente">{(id) => <input id={id} value={chat.botName} maxLength={60} onChange={(event) => set({ botName: event.target.value })} className="clay-input" />}</Field>
          <Field label="Foto do atendente (URL)">{(id) => <input id={id} value={chat.botAvatar} onChange={(event) => set({ botAvatar: event.target.value })} className="clay-input" placeholder="https://" />}</Field>
          <Field label="Texto do campo de digitar">{(id) => <input id={id} value={chat.placeholder} maxLength={80} onChange={(event) => set({ placeholder: event.target.value })} className="clay-input" />}</Field>
          <Field label="Passo inicial">{(id) => <StepSelect id={id} value={chat.startStep} steps={chat.steps} onChange={(startStep) => set({ startStep })} />}</Field>
          <Field label="Convite: título" hint="Pop-up que aparece antes do chat, quando o visitante tenta sair.">
            {(id) => <input id={id} value={chat.inviteTitle} maxLength={120} onChange={(event) => set({ inviteTitle: event.target.value })} className="clay-input" />}
          </Field>
          <Field label="Convite: texto">
            {(id) => <input id={id} value={chat.inviteText} maxLength={300} onChange={(event) => set({ inviteText: event.target.value })} className="clay-input" />}
          </Field>
          <Field label="Convite: botão de aceitar">
            {(id) => <input id={id} value={chat.inviteAccept} maxLength={60} onChange={(event) => set({ inviteAccept: event.target.value })} className="clay-input" />}
          </Field>
          <Field label="Convite: botão de recusar">
            {(id) => <input id={id} value={chat.inviteDecline} maxLength={60} onChange={(event) => set({ inviteDecline: event.target.value })} className="clay-input" />}
          </Field>
          <Field label="Resposta quando não entendo" className="sm:col-span-2">
            {(id) => <input id={id} value={chat.fallbackText} maxLength={300} onChange={(event) => set({ fallbackText: event.target.value })} className="clay-input" />}
          </Field>
        </div>
      </section>

      {chat.steps.map((step, index) => (
        <StepEditor
          key={step.id}
          step={step}
          steps={chat.steps}
          onChange={(next) => set({ steps: chat.steps.map((item, at) => (at === index ? next : item)) })}
          onRemove={() => set({ steps: chat.steps.filter((_, at) => at !== index) })}
        />
      ))}

      {chat.steps.length < 30 && (
        <button
          type="button"
          className="clay-btn-soft self-start"
          onClick={() =>
            set({ steps: [...chat.steps, { id: uid("s"), name: "Novo passo", messages: [], replies: [], fallbackNext: "", revisitNext: "" }] })
          }
        >
          <Plus className="size-4" aria-hidden="true" />
          Adicionar passo
        </button>
      )}
    </div>
  )
}
