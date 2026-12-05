import { CREATORS, POSTS, getCreator } from "@/lib/home/catalog"
import { PostCard } from "@/components/home/post-card"

type FeedViewProps = {
  likedIds: Set<string>
  onToggleLike: (postId: string) => void
}

export function FeedView({ likedIds, onToggleLike }: FeedViewProps) {
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="feed-title" className="home-stagger flex flex-col gap-4">
        <div className="flex items-baseline justify-between px-1">
          <h1 id="feed-title" className="font-display text-xl font-bold">
            Posts recentes
          </h1>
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
