"use client"

import { useState } from "react"
import useSWR from "swr"
import { ArrowLeft, Lock, Play } from "lucide-react"
import { DefaultAvatar } from "@/components/home/default-avatar"
import { PLAN_LABEL, type ContentItem, type Plan, type Subscription } from "@/lib/members/types"

type SubscriptionsViewProps = {
  loggedIn: boolean
  token: string | null
  onLogin: () => void
  onSignup: () => void
}

type ContentPayload = { subscription: Subscription; items: ContentItem[]; locked: { plan: Plan; count: number }[] }

async function authedFetch<T>([url, token]: readonly [string, string]): Promise<T> {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
  if (!response.ok) throw new Error(String(response.status))
  return response.json() as Promise<T>
}

const dateFormat = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : "")

function statusLine(subscription: Subscription) {
  if (subscription.status === "canceled") return "Cancelada"
  if (subscription.status === "canceling") return `Cancelada · acesso até ${formatDate(subscription.endsAt)}`
  if (subscription.oneTime) return "Acesso vitalício"
  return subscription.renewsAt ? `Renova em ${formatDate(subscription.renewsAt)}` : "Ativa"
}

export function SubscriptionsView({ loggedIn, token, onLogin, onSignup }: SubscriptionsViewProps) {
  const [openSlug, setOpenSlug] = useState<string | null>(null)
  const { data, error, isLoading } = useSWR<{ subscriptions: Subscription[] }>(
    token ? (["/api/members/subscriptions", token] as const) : null,
    authedFetch,
  )

  if (!loggedIn || !token) {
    return (
      <section aria-labelledby="subs-title" className="flex flex-col gap-4">
        <h1 id="subs-title" className="px-1 font-display text-3xl font-extrabold">Assinaturas</h1>
        <div className="clay-panel flex flex-col items-center gap-4 px-6 py-10 text-center">
          <h2 className="font-display text-xl font-bold">Entre para ver seus acessos</h2>
          <p className="max-w-xs text-[15px] leading-relaxed text-pretty text-home-muted">
            Suas assinaturas e os conteúdos liberados ficam guardados na sua conta.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onLogin} className="clay-key h-11 px-5 text-sm font-semibold">Entrar</button>
            <button type="button" onClick={onSignup} className="clay-orange h-11 px-5 text-sm font-bold">Criar conta</button>
          </div>
        </div>
      </section>
    )
  }

  if (openSlug) return <SubscriptionDetail slug={openSlug} token={token} onBack={() => setOpenSlug(null)} />

  const subscriptions = data?.subscriptions ?? []
  return (
    <section aria-labelledby="subs-title" className="flex flex-col gap-4">
      <h1 id="subs-title" className="px-1 font-display text-3xl font-extrabold">Assinaturas</h1>
      {isLoading && <p className="px-1 text-sm text-home-muted" role="status">Carregando seus acessos…</p>}
      {error && <p className="px-1 text-sm text-home-muted" role="alert">Não foi possível carregar agora. Tente novamente em instantes.</p>}
      {data && subscriptions.length === 0 && (
        <div className="clay-panel px-6 py-10 text-center">
          <h2 className="font-display text-xl font-bold">Nenhuma assinatura ainda</h2>
          <p className="mx-auto mt-1 max-w-xs text-[15px] leading-relaxed text-pretty text-home-muted">
            Quando você comprar o acesso a um criador, ele aparece aqui com todo o conteúdo liberado.
          </p>
        </div>
      )}
      <ul className="flex flex-col gap-3">
        {subscriptions.map((subscription) => (
          <li key={subscription.slug}>
            <button type="button" onClick={() => setOpenSlug(subscription.slug)} className="clay-panel flex w-full items-center gap-3 p-3 text-left">
              <Avatar src={subscription.modelAvatar} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-display text-base font-bold">{subscription.modelName}</span>
                <span className="truncate text-sm text-home-muted">{subscription.modelHandle}</span>
                <span className="mt-0.5 truncate text-xs font-semibold text-home-accent-deep">{statusLine(subscription)}</span>
              </span>
              <span className="clay-well shrink-0 px-3 py-1 text-xs font-bold">{PLAN_LABEL[subscription.plan]}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Avatar({ src }: { src: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className="size-14 shrink-0 rounded-full object-cover" />
  ) : (
    <DefaultAvatar className="size-14 shrink-0" />
  )
}

function SubscriptionDetail({ slug, token, onBack }: { slug: string; token: string; onBack: () => void }) {
  const key = [`/api/members/subscriptions/${slug}`, token] as const
  const { data, error, isLoading, mutate } = useSWR<ContentPayload>(key, authedFetch, { revalidateOnFocus: false })
  const [confirming, setConfirming] = useState(false)
  const [canceling, setCanceling] = useState(false)
  const [message, setMessage] = useState("")
  const [viewing, setViewing] = useState<ContentItem | null>(null)

  async function cancel() {
    setCanceling(true)
    setMessage("")
    try {
      const response = await fetch(`/api/members/subscriptions/${slug}/cancel`, { method: "POST", headers: { Authorization: `Bearer ${token}` } })
      const body = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) setMessage(body.error ?? "Não foi possível cancelar agora.")
      else await mutate()
    } catch {
      setMessage("Sem conexão. Tente novamente.")
    } finally {
      setCanceling(false)
      setConfirming(false)
    }
  }

  const subscription = data?.subscription
  const collections = new Map<string, ContentItem[]>()
  for (const item of data?.items ?? []) collections.set(item.collection, [...(collections.get(item.collection) ?? []), item])

  return (
    <section className="flex flex-col gap-4" aria-label="Detalhes da assinatura">
      <button type="button" onClick={onBack} className="flex w-fit items-center gap-1.5 px-1 text-sm font-semibold text-home-muted">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Voltar
      </button>

      {isLoading && <p className="px-1 text-sm text-home-muted" role="status">Carregando conteúdo…</p>}
      {error && <p className="px-1 text-sm text-home-muted" role="alert">Não foi possível abrir essa assinatura.</p>}

      {subscription && (
        <>
          <div className="clay-panel flex items-center gap-3 p-4">
            <Avatar src={subscription.modelAvatar} />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-xl font-extrabold">{subscription.modelName}</h1>
              <p className="truncate text-sm text-home-muted">{subscription.modelHandle}</p>
              <p className="mt-0.5 text-xs font-semibold text-home-accent-deep">{PLAN_LABEL[subscription.plan]} · {statusLine(subscription)}</p>
            </div>
          </div>

          {data.items.length === 0 && (
            <p className="clay-well px-4 py-6 text-center text-sm text-home-muted">
              {subscription.status === "canceled" ? "Seu acesso a este conteúdo foi encerrado." : "Os conteúdos deste criador ainda estão sendo preparados. Volte em breve."}
            </p>
          )}

          {[...collections.entries()].map(([name, items]) => (
            <div key={name} className="flex flex-col gap-2">
              <h2 className="px-1 font-display text-base font-bold">{name}</h2>
              <ul className="grid grid-cols-3 gap-2">
                {items.map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => setViewing(item)} aria-label={item.title || (item.kind === "video" ? "Abrir vídeo" : "Abrir foto")} className="clay-well relative block aspect-square w-full overflow-hidden">
                      {item.kind === "video" ? (
                        <>
                          <video src={item.url} preload="metadata" muted playsInline className="size-full object-cover" />
                          <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                            <Play className="size-7" aria-hidden="true" />
                          </span>
                        </>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.url} alt={item.title} loading="lazy" className="size-full object-cover" />
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {data.locked.length > 0 && subscription.status !== "canceled" && (
            <div className="clay-well flex items-start gap-3 px-4 py-3 text-sm text-home-muted">
              <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                {data.locked.map((entry) => `${entry.count} ${entry.count === 1 ? "conteúdo" : "conteúdos"} do plano ${PLAN_LABEL[entry.plan]}`).join(" e ")} {data.locked.length > 1 ? "ficam" : "fica"} disponíveis em um plano superior.
              </p>
            </div>
          )}

          {message && <p role="alert" className="px-1 text-sm font-semibold text-home-accent-deep">{message}</p>}

          {subscription.status === "active" && (
            <div className="flex flex-col gap-2 pt-2">
              {!confirming ? (
                <button type="button" onClick={() => setConfirming(true)} className="clay-key h-11 text-sm font-semibold">
                  {subscription.oneTime ? "Encerrar meu acesso" : "Cancelar assinatura"}
                </button>
              ) : (
                <div className="clay-panel flex flex-col gap-3 p-4">
                  <p className="text-sm leading-relaxed text-home-ink">
                    {subscription.oneTime
                      ? "Seu acesso será encerrado agora e o conteúdo deixa de aparecer."
                      : `Você mantém o acesso até ${formatDate(subscription.renewsAt)} e não será cobrado de novo.`}
                  </p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setConfirming(false)} disabled={canceling} className="clay-key h-11 flex-1 text-sm font-semibold">Manter</button>
                    <button type="button" onClick={cancel} disabled={canceling} className="clay-orange h-11 flex-1 text-sm font-bold disabled:opacity-70">
                      {canceling ? "Cancelando…" : "Confirmar"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {viewing && (
        <div role="dialog" aria-modal="true" aria-label={viewing.title || "Visualizar conteúdo"} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-3" onClick={() => setViewing(null)}>
          {viewing.kind === "video" ? (
            <video src={viewing.url} controls autoPlay playsInline className="max-h-full max-w-full rounded-xl" onClick={(event) => event.stopPropagation()} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={viewing.url} alt={viewing.title} className="max-h-full max-w-full rounded-xl object-contain" onClick={(event) => event.stopPropagation()} />
          )}
          <button type="button" onClick={() => setViewing(null)} className="absolute top-4 right-4 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold text-white">Fechar</button>
        </div>
      )}
    </section>
  )
}
