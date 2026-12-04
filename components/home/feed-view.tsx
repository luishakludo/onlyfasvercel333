"use client"

import { CREATORS, POSTS, getCreator, type Creator } from "@/lib/home/catalog"
import { CreatorCta } from "@/components/home/creator-cta"
import { PostCard } from "@/components/home/post-card"
import { TopCreators } from "@/components/home/top-creators"

type FeedViewProps = {
  likedIds: Set<string>
  showCreatorCta: boolean
  onToggleLike: (postId: string) => void
  onOpenCreator: (creator: Creator) => void
  onSeeAll: () => void
  onBecomeCreator: () => void
}

export function FeedView({
  likedIds,
  showCreatorCta,
  onToggleLike,
  onOpenCreator,
  onSeeAll,
  onBecomeCreator,
}: FeedViewProps) {
  return (
    <div className="flex flex-col gap-6">
      <TopCreators creators={CREATORS} onOpen={onOpenCreator} onSeeAll={onSeeAll} />

      {POSTS.map((post, index) => {
        const creator = getCreator(post.creatorId)
        if (!creator) return null
        return (
          <div key={post.id} className="flex flex-col gap-6">
            <PostCard
              post={post}
              creator={creator}
              liked={likedIds.has(post.id)}
              onToggleLike={() => onToggleLike(post.id)}
              onOpenCreator={() => onOpenCreator(creator)}
            />
            {index === 0 && showCreatorCta && <CreatorCta onStart={onBecomeCreator} />}
          </div>
        )
      })}
    </div>
  )
}
