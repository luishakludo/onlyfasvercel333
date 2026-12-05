import Image from "next/image"
import { BadgeCheck, Heart, MessageCircle } from "lucide-react"
import { formatPrice, type Creator, type Post } from "@/lib/home/catalog"
import { cn } from "@/lib/utils"

type PostCardProps = {
  post: Post
  creator: Creator
  liked: boolean
  onToggleLike: (postId: string) => void
}

export function PostCard({ post, creator, liked, onToggleLike }: PostCardProps) {
  return (
    <article className="clay-panel flex flex-col gap-4 p-4">
      <header className="flex items-center gap-3">
        <span className="clay-well shrink-0 rounded-full p-1">
          <Image
            src={creator.avatar || "/placeholder.svg"}
            alt={`Foto de ${creator.name}`}
            width={48}
            height={48}
            className="size-12 rounded-full object-cover"
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-display text-lg leading-tight font-bold">
            <span className="truncate">{creator.name}</span>
            <BadgeCheck className="size-5 shrink-0 text-home-accent" aria-label="Criador verificado" />
          </p>
          <p className="truncate text-sm text-home-muted">@{creator.handle}</p>
        </div>
        <time className="clay-well shrink-0 px-3 py-1 text-sm font-medium text-home-muted">{post.date}</time>
      </header>

      <p className="text-[15px] leading-relaxed text-pretty">{post.text}</p>

      <div className="clay-well p-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[0.8rem]">
          <Image
            src={post.image || "/placeholder.svg"}
            alt={`Imagem do post de ${creator.name}`}
            fill
            sizes="(max-width: 640px) 90vw, 560px"
            className="object-cover"
          />
        </div>
      </div>

      <footer className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onToggleLike(post.id)}
          aria-pressed={liked}
          aria-label={liked ? "Remover curtida" : "Curtir post"}
          className="clay-key flex h-11 items-center gap-2 px-4 text-sm font-semibold"
        >
          <Heart
            className={cn("size-5", liked && "fill-home-accent text-home-accent")}
            aria-hidden="true"
          />
          {post.likes + (liked ? 1 : 0)}
        </button>
        <span className="clay-key flex h-11 items-center gap-2 px-4 text-sm font-semibold">
          <MessageCircle className="size-5" aria-hidden="true" />
          <span className="sr-only">Comentários:</span>
          {post.comments}
        </span>
        <span className="clay-well ml-auto px-3 py-2 text-sm font-semibold text-home-accent-deep">
          {formatPrice(creator.price)}/mês
        </span>
      </footer>
    </article>
  )
}
