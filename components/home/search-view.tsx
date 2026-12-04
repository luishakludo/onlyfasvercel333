"use client"

import Image from "next/image"
import { BadgeCheck, Search } from "lucide-react"
import { CREATORS, POSTS, getCreator, type Creator } from "@/lib/home/catalog"
import { PostCard } from "@/components/home/post-card"

type SearchViewProps = {
  query: string
  likedIds: Set<string>
  onQueryChange: (query: string) => void
  onToggleLike: (postId: string) => void
  onOpenCreator: (creator: Creator) => void
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

export function SearchView({ query, likedIds, onQueryChange, onToggleLike, onOpenCreator }: SearchViewProps) {
  const term = normalize(query.trim().replace(/^@/, ""))

  const creators = CREATORS.filter(
    (creator) =>
      !term ||
      normalize(creator.name).includes(term) ||
      normalize(creator.handle).includes(term) ||
      normalize(creator.tagline).includes(term),
  )
  const creatorIds = new Set(creators.map((creator) => creator.id))
  const posts = term
    ? POSTS.filter((post) => creatorIds.has(post.creatorId) || normalize(post.text).includes(term))
    : []

  return (
    <section aria-labelledby="search-title" className="flex flex-col gap-5">
      <h2 id="search-title" className="sr-only">
        Busca
      </h2>

      <div className="flex h-14 items-center gap-3 rounded-full bg-home-surface px-5 shadow-sm focus-within:ring-2 focus-within:ring-home-accent">
        <Search className="size-5 text-home-muted" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Buscar criadores e posts"
          aria-label="Buscar criadores e posts"
          className="h-full flex-1 bg-transparent text-base outline-none placeholder:text-home-muted"
        />
      </div>

      {creators.length === 0 ? (
        <p className="py-10 text-center text-home-muted">Nenhum criador encontrado para &ldquo;{query}&rdquo;.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {creators.map((creator) => (
            <li key={creator.id}>
              <button
                type="button"
                onClick={() => onOpenCreator(creator)}
                className="flex w-full items-center gap-4 rounded-3xl bg-home-surface p-3 text-left shadow-sm"
              >
                <span className="relative size-14 shrink-0 overflow-hidden rounded-full">
                  <Image src={creator.avatar || "/placeholder.svg"} alt={`Foto de ${creator.name}`} fill sizes="56px" className="object-cover" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-bold">
                    <span className="truncate">{creator.name}</span>
                    <BadgeCheck className="size-4 shrink-0 text-home-accent" aria-label="Perfil verificado" />
                  </span>
                  <span className="block truncate text-sm text-home-muted">@{creator.handle}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {posts.length > 0 && (
        <div className="flex flex-col gap-6">
          {posts.map((post) => {
            const creator = getCreator(post.creatorId)
            if (!creator) return null
            return (
              <PostCard
                key={post.id}
                post={post}
                creator={creator}
                liked={likedIds.has(post.id)}
                onToggleLike={() => onToggleLike(post.id)}
                onOpenCreator={() => onOpenCreator(creator)}
              />
            )
          })}
        </div>
      )}
    </section>
  )
}
