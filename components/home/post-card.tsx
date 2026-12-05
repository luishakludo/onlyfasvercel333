"use client"

import { useState } from "react"
import Image from "next/image"
import { Bookmark, Ellipsis, Heart } from "lucide-react"
import type { Creator, Post } from "@/lib/home/catalog"
import { VerifiedBadge } from "@/components/home/verified-badge"
import { cn } from "@/lib/utils"

type PostCardProps = {
  post: Post
  creator: Creator
  liked: boolean
  onToggleLike: (postId: string) => void
}

export function PostCard({ post, creator, liked, onToggleLike }: PostCardProps) {
  const [saved, setSaved] = useState(false)

  return (
    <article className="clay-panel home-lift flex flex-col gap-4 p-4">
      <header className="flex items-start gap-3">
        <span className="clay-well shrink-0 rounded-full p-1">
          <Image
            src={creator.avatar || "/placeholder.svg"}
            alt={`Foto de ${creator.name}`}
            width={48}
            height={48}
            className="size-12 rounded-full object-cover"
          />
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="flex items-center gap-1.5 font-display text-lg leading-tight font-bold">
            <span className="truncate">{creator.name}</span>
            <VerifiedBadge />
          </p>
          <p className="truncate text-sm text-home-muted">
            @{creator.handle} · {post.date}
          </p>
        </div>
        <button
          type="button"
          aria-label="Mais opções do post"
          className="grid size-8 shrink-0 place-items-center rounded-full text-home-muted hover:bg-home-bg/70"
        >
          <Ellipsis className="size-5" aria-hidden="true" />
        </button>
      </header>

      <p className="text-[15px] leading-relaxed text-pretty">{post.text}</p>

      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem]">
        <Image
          src={post.image || "/placeholder.svg"}
          alt={`Imagem do post de ${creator.name}`}
          fill
          sizes="(max-width: 640px) 90vw, 560px"
          className="object-cover"
        />
      </div>

      <footer className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={() => onToggleLike(post.id)}
          aria-pressed={liked}
          aria-label={liked ? "Remover curtida" : "Curtir post"}
          className="flex h-10 items-center gap-2 text-sm font-semibold"
        >
          <Heart className={cn("size-6", liked && "fill-home-accent text-home-accent")} aria-hidden="true" />
          {post.likes + (liked ? 1 : 0)}
        </button>
        <button
          type="button"
          onClick={() => setSaved((value) => !value)}
          aria-pressed={saved}
          aria-label={saved ? "Remover dos salvos" : "Salvar post"}
          className="grid size-10 place-items-center"
        >
          <Bookmark className={cn("size-6", saved && "fill-home-ink")} aria-hidden="true" />
        </button>
      </footer>
    </article>
  )
}
