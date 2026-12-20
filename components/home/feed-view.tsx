"use client"

import { useState } from "react"
import useSWR from "swr"
import { MediaViewer } from "@/components/home/media-viewer"
import { MemberPostCard, type MemberPostView } from "@/components/home/member-post-card"

type FeedViewProps = {
  token: string | null
}

async function fetchMemberPosts([url, token]: readonly [string, string]) {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" })
  if (!response.ok) return { posts: [] as MemberPostView[] }
  return (await response.json()) as { posts: MemberPostView[] }
}

export function FeedView({ token }: FeedViewProps) {
  const [viewing, setViewing] = useState<MemberPostView | null>(null)
  const { data, isLoading } = useSWR(token ? (["/api/members/feed", token] as const) : null, fetchMemberPosts, { revalidateOnFocus: true })
  const memberPosts = data?.posts ?? []

  const emptyMessage = !token
    ? "Entre na sua conta para ver as postagens das modelos que você assinou."
    : isLoading
      ? "Carregando suas postagens..."
      : "Ainda não há postagens por aqui. Quando as modelos que você assinou publicarem, elas aparecem neste feed."

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="feed-title" className="home-stagger flex flex-col gap-4">
        <div className="flex items-baseline justify-between px-1">
          <h1 id="feed-title" className="font-display text-xl font-bold">
            Posts recentes
          </h1>
          {memberPosts.length > 0 && <span className="text-sm text-home-muted">{memberPosts.length} dos seus acessos</span>}
        </div>

        {memberPosts.length === 0 && (
          <p className="clay-well px-5 py-10 text-center text-sm leading-relaxed text-pretty text-home-muted" role="status">
            {emptyMessage}
          </p>
        )}

        {memberPosts.map((post) => (
          <MemberPostCard key={post.id} post={post} onOpen={setViewing} />
        ))}
      </section>

      {viewing && <MediaViewer url={viewing.url} kind={viewing.kind} label={viewing.caption || viewing.modelName} onClose={() => setViewing(null)} />}
    </div>
  )
}
