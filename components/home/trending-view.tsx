"use client"

import Image from "next/image"
import { BadgeCheck } from "lucide-react"
import { CREATORS, formatCount, formatPrice, type Creator } from "@/lib/home/catalog"

type TrendingViewProps = {
  onOpenCreator: (creator: Creator) => void
}

export function TrendingView({ onOpenCreator }: TrendingViewProps) {
  const ranked = [...CREATORS].sort((a, b) => b.subscribers - a.subscribers)

  return (
    <section aria-labelledby="trending-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="trending-title" className="text-2xl font-extrabold tracking-tight">
          Em alta
        </h2>
        <p className="text-sm text-home-muted">Os perfis que mais cresceram esta semana.</p>
      </div>

      <ol className="flex flex-col gap-3">
        {ranked.map((creator, index) => (
          <li key={creator.id}>
            <button
              type="button"
              onClick={() => onOpenCreator(creator)}
              className="flex w-full items-center gap-4 rounded-3xl bg-home-surface p-3 pr-5 text-left shadow-sm"
            >
              <span className="w-8 text-center text-3xl font-extrabold text-home-accent">{index + 1}</span>
              <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl">
                <Image src={creator.avatar || "/placeholder.svg"} alt={`Foto de ${creator.name}`} fill sizes="64px" className="object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-bold">
                  <span className="truncate">{creator.name}</span>
                  <BadgeCheck className="size-4 shrink-0 text-home-accent" aria-label="Perfil verificado" />
                </span>
                <span className="block truncate text-sm text-home-muted">{creator.tagline}</span>
                <span className="mt-0.5 block text-xs font-semibold text-home-muted">
                  {formatCount(creator.subscribers)} assinantes
                </span>
              </span>
              <span className="text-sm font-bold">{formatPrice(creator.price)}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
