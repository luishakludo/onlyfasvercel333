"use client"

import Image from "next/image"
import { BadgeCheck, ChevronRight } from "lucide-react"
import type { Creator } from "@/lib/home/catalog"

type TopCreatorsProps = {
  creators: Creator[]
  onOpen: (creator: Creator) => void
  onSeeAll: () => void
}

export function TopCreators({ creators, onOpen, onSeeAll }: TopCreatorsProps) {
  return (
    <section aria-labelledby="top-creators-title" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id="top-creators-title" className="text-2xl font-extrabold tracking-tight">
          Top Creators
        </h2>
        <button type="button" onClick={onSeeAll} aria-label="Ver todos os criadores" className="p-1">
          <ChevronRight className="size-6" aria-hidden="true" />
        </button>
      </div>

      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {creators.map((creator, index) => (
          <li key={creator.id} className="w-[72%] max-w-[18rem] shrink-0 snap-start">
            <button
              type="button"
              onClick={() => onOpen(creator)}
              className="relative block aspect-[3/4] w-full overflow-hidden rounded-3xl text-left"
            >
              <Image
                src={creator.avatar || "/placeholder.svg"}
                alt={`Foto de ${creator.name}`}
                fill
                sizes="(max-width: 640px) 72vw, 288px"
                className="object-cover"
                priority={index < 2}
              />
              <span className="absolute inset-0 bg-gradient-to-t from-home-ink/85 via-home-ink/10 to-transparent" aria-hidden="true" />
              <span className="absolute inset-x-4 bottom-4 flex flex-col text-home-surface">
                <span className="text-7xl font-extrabold leading-none">{index + 1}</span>
                <span className="mt-1 flex items-center gap-1.5 text-xl font-extrabold uppercase leading-tight">
                  {creator.name}
                  <BadgeCheck className="size-5 shrink-0 text-home-accent" aria-label="Perfil verificado" />
                </span>
                <span className="text-sm font-medium opacity-90">@{creator.handle}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
