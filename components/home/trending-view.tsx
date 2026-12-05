import Image from "next/image"
import { BadgeCheck } from "lucide-react"
import { CREATORS, formatCount, formatPrice } from "@/lib/home/catalog"

const RANKED = [...CREATORS].sort((a, b) => b.subscribers - a.subscribers)

export function TrendingView() {
  return (
    <section aria-labelledby="trending-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 px-1">
        <h1 id="trending-title" className="font-display text-3xl font-extrabold">
          Em alta
        </h1>
        <p className="text-[15px] text-home-muted">Criadores com mais assinantes agora.</p>
      </div>

      <ol className="home-stagger flex flex-col gap-3">
        {RANKED.map((creator, index) => (
          <li key={creator.id} className="clay-panel home-lift flex items-center gap-3 p-3">
            <span className="clay-well grid size-11 shrink-0 place-items-center font-display text-lg font-extrabold">
              {index + 1}
            </span>
            <Image
              src={creator.avatar || "/placeholder.svg"}
              alt={`Foto de ${creator.name}`}
              width={52}
              height={52}
              className="size-13 shrink-0 rounded-full object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-display text-base leading-tight font-bold">
                <span className="truncate">{creator.name}</span>
                <BadgeCheck className="size-4 shrink-0 text-home-accent" aria-label="Criador verificado" />
              </p>
              <p className="truncate text-sm text-home-muted">
                @{creator.handle} · {formatCount(creator.subscribers)} assinantes
              </p>
            </div>
            <span className="clay-well shrink-0 px-3 py-2 text-sm font-bold whitespace-nowrap text-home-accent-deep">
              {formatPrice(creator.price)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
