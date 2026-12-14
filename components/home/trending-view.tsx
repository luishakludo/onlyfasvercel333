import Image from "next/image"
import { CREATORS, formatCount } from "@/lib/home/catalog"
import { VerifiedBadge } from "@/components/home/verified-badge"

const RANKED = [...CREATORS].sort((a, b) => b.subscribers - a.subscribers)
const [FIRST, ...OTHERS] = RANKED

export function TrendingView() {
  return (
    <section aria-labelledby="trending-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1 px-1">
        <h1 id="trending-title" className="font-display text-3xl font-extrabold">
          Em alta
        </h1>
        <p className="text-[15px] text-home-muted">As criadoras mais seguidas agora.</p>
      </div>

      <div className="home-stagger flex flex-col gap-3">
        <article className="clay-panel home-lift flex flex-col items-center gap-3 px-5 py-6 text-center">
          <span className="clay-orange px-3 py-1 text-xs font-extrabold tracking-wide uppercase">Nº 1 da semana</span>
          <span className="clay-well rounded-full p-1.5">
            <Image
              src={FIRST.avatar || "/placeholder.svg"}
              alt={`Foto de ${FIRST.name}`}
              width={112}
              height={112}
              className="size-28 rounded-full object-cover"
            />
          </span>
          <div className="flex flex-col items-center gap-0.5">
            <p className="flex items-center gap-1.5 font-display text-2xl leading-tight font-extrabold">
              {FIRST.name}
              <VerifiedBadge className="size-6" />
            </p>
            <p className="text-sm text-home-muted">@{FIRST.handle}</p>
          </div>
          <p className="max-w-xs text-[15px] text-pretty text-home-muted">{FIRST.tagline}</p>
          <p className="clay-well px-4 py-1.5 text-sm font-semibold">{formatCount(FIRST.subscribers)} seguidores</p>
        </article>

        <ol className="flex flex-col gap-3" start={2}>
          {OTHERS.map((creator, index) => (
            <li key={creator.id} className="clay-panel home-lift flex items-center gap-3 p-3">
              <span className="w-6 shrink-0 text-center font-display text-xl font-extrabold text-home-muted">
                {index + 2}
              </span>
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
                <p className="flex items-center gap-1.5 font-display text-base leading-tight font-bold">
                  <span className="truncate">{creator.name}</span>
                  <VerifiedBadge className="size-4" />
                </p>
                <p className="truncate text-sm text-home-muted">@{creator.handle}</p>
              </div>
              <p className="shrink-0 text-right leading-tight">
                <span className="block font-display text-base font-bold">{formatCount(creator.subscribers)}</span>
                <span className="block text-xs text-home-muted">seguidores</span>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
