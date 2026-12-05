import { CREATORS, POSTS, getCreator } from "@/lib/home/catalog"
import type { Account } from "@/lib/home/session"
import { PostCard } from "@/components/home/post-card"

type FeedViewProps = {
  account: Account | null
  likedIds: Set<string>
  onToggleLike: (postId: string) => void
  onSignup: () => void
  onOpenAccount: () => void
}

export function FeedView({ account, likedIds, onToggleLike, onSignup, onOpenAccount }: FeedViewProps) {
  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="welcome-title"
        className="clay-orange flex flex-col gap-5 rounded-[2.25rem] p-6"
      >
        <div className="flex flex-col gap-1.5">
          <h1 id="welcome-title" className="font-display text-3xl leading-tight font-extrabold text-balance">
            {account ? `Olá, @${account.username}` : "Seu espaço privado"}
          </h1>
          <p className="text-[15px] leading-relaxed font-medium text-pretty">
            {account
              ? "Acompanhe o feed e veja tudo o que você comprou em um só lugar."
              : "Crie sua conta só com @usuário e senha e acompanhe os criadores."}
          </p>
        </div>
        <button
          type="button"
          onClick={account ? onOpenAccount : onSignup}
          className="clay-key h-12 self-start px-6 text-[15px] font-bold text-home-ink"
        >
          {account ? "Ver minhas compras" : "Criar minha conta"}
        </button>
      </section>

      <section aria-labelledby="feed-title" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between px-1">
          <h2 id="feed-title" className="font-display text-xl font-bold">
            Posts recentes
          </h2>
          <span className="text-sm text-home-muted">{CREATORS.length} criadores</span>
        </div>
        {POSTS.map((post) => {
          const creator = getCreator(post.creatorId)
          if (!creator) return null
          return (
            <PostCard
              key={post.id}
              post={post}
              creator={creator}
              liked={likedIds.has(post.id)}
              onToggleLike={onToggleLike}
            />
          )
        })}
      </section>
    </div>
  )
}
