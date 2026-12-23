"use client"

import { DefaultAvatar } from "@/components/home/default-avatar"
import { VerifiedBadge } from "@/components/home/verified-badge"

export type MemberPostView = {
  id: string
  modelName: string
  modelHandle: string
  modelAvatar: string
  kind: "photo" | "video"
  caption: string
  url: string
  createdAt: string
}

const relative = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" })

function timeAgo(iso: string) {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000)
  const abs = Math.abs(minutes)
  if (abs < 60) return relative.format(minutes, "minute")
  if (abs < 60 * 24) return relative.format(Math.round(minutes / 60), "hour")
  if (abs < 60 * 24 * 30) return relative.format(Math.round(minutes / 60 / 24), "day")
  return relative.format(Math.round(minutes / 60 / 24 / 30), "month")
}

type Props = {
  post: MemberPostView
  /** Abre a mídia em tela cheia. */
  onOpen?: (post: MemberPostView) => void
  /** Esconde o cabeçalho quando o card já está dentro do perfil da modelo. */
  hideHeader?: boolean
}

export function MemberPostCard({ post, onOpen, hideHeader }: Props) {
  return (
    <article className="clay-panel flex flex-col gap-3 p-4">
      {!hideHeader && (
        <header className="flex items-center gap-3">
          {post.modelAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.modelAvatar} alt="" className="size-11 shrink-0 rounded-full object-cover" />
          ) : (
            <DefaultAvatar className="size-11 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 font-display text-base leading-tight font-bold">
              <span className="truncate">{post.modelName}</span>
              <VerifiedBadge />
            </p>
            <p className="truncate text-sm text-home-muted">
              {post.modelHandle} · {timeAgo(post.createdAt)}
            </p>
          </div>
        </header>
      )}

      <button
        type="button"
        onClick={() => onOpen?.(post)}
        aria-label={post.kind === "video" ? "Abrir vídeo em tela cheia" : "Abrir foto em tela cheia"}
        className="relative block w-full overflow-hidden rounded-[1.5rem] bg-home-bg"
      >
        {post.kind === "video" ? (
          <video src={post.url} muted playsInline preload="metadata" className="max-h-[32rem] w-full object-cover" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.url} alt={post.caption || `Postagem de ${post.modelName}`} loading="lazy" className="max-h-[32rem] w-full object-cover" />
        )}
      </button>

      {post.caption && (
        <p className="px-1 text-[15px] leading-relaxed text-pretty">
          <span className="font-bold">{post.modelHandle || post.modelName}</span> {post.caption}
        </p>
      )}
    </article>
  )
}
