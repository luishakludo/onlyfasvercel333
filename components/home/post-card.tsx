"use client"

import Image from "next/image"
import { BadgeCheck, Heart, MessageCircle, MoreVertical, Star } from "lucide-react"
import type { Creator, Post } from "@/lib/home/catalog"
import { formatCount } from "@/lib/home/catalog"

type PostCardProps = {
  post: Post
  creator: Creator
  liked: boolean
  onToggleLike: () => void
  onOpenCreator: () => void
}

export function PostCard({ post, creator, liked, onToggleLike, onOpenCreator }: PostCardProps) {
  const likes = post.likes + (liked ? 1 : 0)

  return (
    <article className="overflow-hidden rounded-3xl bg-home-surface shadow-sm">
      <div className="flex items-start gap-3 p-4">
        <button type="button" onClick={onOpenCreator} className="relative size-12 shrink-0 overflow-hidden rounded-full">
          <Image src={creator.avatar || "/placeholder.svg"} alt={`Foto de ${creator.name}`} fill sizes="48px" className="object-cover" />
        </button>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={onOpenCreator} className="flex items-center gap-1.5 text-left text-lg font-bold leading-tight">
            <span className="truncate">{creator.name}</span>
            <BadgeCheck className="size-5 shrink-0 text-home-accent" aria-label="Perfil verificado" />
          </button>
          <p className="truncate text-sm text-home-muted">@{creator.handle}</p>
        </div>
        <span className="pt-1 text-sm text-home-muted">{post.date}</span>
        <button type="button" aria-label="Mais opções" className="p-1 text-home-muted">
          <MoreVertical className="size-5" aria-hidden="true" />
        </button>
      </div>

      <p className="text-pretty px-4 pb-4 leading-relaxed">{post.text}</p>

      <div className="relative aspect-[4/3] w-full">
        <Image
          src={post.image || "/placeholder.svg"}
          alt={`Publicação de ${creator.name}`}
          fill
          sizes="(max-width: 640px) 100vw, 576px"
          className="object-cover"
        />
        <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-home-ink/75 px-3 py-1.5 text-sm font-semibold text-home-surface">
          <Star className="size-4" aria-hidden="true" />
          ultra HD
        </span>
      </div>

      <div className="flex items-center gap-5 px-4 py-3">
        <button
          type="button"
          onClick={onToggleLike}
          aria-pressed={liked}
          className={`flex items-center gap-1.5 text-sm font-semibold ${liked ? "text-home-accent" : "text-home-ink"}`}
        >
          <Heart className={`size-5 ${liked ? "fill-current" : ""}`} aria-hidden="true" />
          {formatCount(likes)}
        </button>
        <span className="flex items-center gap-1.5 text-sm font-semibold text-home-ink">
          <MessageCircle className="size-5" aria-hidden="true" />
          {formatCount(post.comments)}
        </span>
      </div>
    </article>
  )
}
