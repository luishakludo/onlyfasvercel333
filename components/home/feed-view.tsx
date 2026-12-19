"use client"

import { useState } from "react"
import useSWR from "swr"
import { CREATORS, POSTS, getCreator } from "@/lib/home/catalog"
import { MediaViewer } from "@/components/home/media-viewer"
import { MemberPostCard, type MemberPostView } from "@/components/home/member-post-card"
import { PostCard } from "@/components/home/post-card"

type FeedViewProps = {
  token: string | null
  likedIds: Set<string>
  onToggleLike: (postId: string) => void
}

async function fetchMemberPosts([url, token]: readonly [string, string]) {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
  if (!response.ok) return { posts: [] as MemberPostView[] }
  return (await response.json()) as { posts: MemberPostView[] }
}

export function FeedView({ token, likedIds, onToggleLike }: FeedViewProps) {
  const [viewing, setViewing] = useState<MemberPostView | null>(null)
  const { data } = useSWR(token ? (["/api/members/feed", token] as const) : null, fetchMemberPosts, { revalidateOnFocus: true })
  const memberPosts = data?.posts ?? []

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="feed-title" className="home-stagger flex flex-col gap-4">
        <div className="flex items-baseline justify-between px-1">
          <h1 id="feed-title" className="font-display text-xl font-bold">
            Posts recentes
          </h1>
          <span className="text-sm text-home-muted">{memberPosts.length ? `${memberPosts.length} dos seus acessos` : `${CREATORS.length} criadores`}</span>
        </div>

        {memberPosts.map((post) => (
          <MemberPostCard key={post.id} post={post} onOpen={setViewing} />
        ))}

        {POSTS.map((post) => {
          const creator = getCreator(post.creatorId)
          if (!creator) return null
          return <PostCard key={post.id} post={post} creator={creator} liked={likedIds.has(post.id)} onToggleLike={onToggleLike} />
        })}
      </section>

      {viewing && <MediaViewer url={viewing.url} kind={viewing.kind} label={viewing.caption || viewing.modelName} onClose={() => setViewing(null)} />}
    </div>
  )
}
