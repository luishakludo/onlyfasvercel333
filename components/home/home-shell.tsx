"use client"

import { useState } from "react"
import type { Creator } from "@/lib/home/catalog"
import { getUserRole, useHomeUser, type HomeRole } from "@/lib/home/use-home-user"
import { AccountView } from "@/components/home/account-view"
import { AuthDialog, type AuthMode } from "@/components/home/auth-dialog"
import { BottomNav, type HomeTab } from "@/components/home/bottom-nav"
import { ChatView } from "@/components/home/chat-view"
import { FeedView } from "@/components/home/feed-view"
import { HomeHeader } from "@/components/home/home-header"
import { SearchView } from "@/components/home/search-view"
import { TrendingView } from "@/components/home/trending-view"

type AuthRequest = { mode: AuthMode; role: HomeRole }

export function HomeShell() {
  const { user, ready } = useHomeUser()
  const [tab, setTab] = useState<HomeTab>("feed")
  const [query, setQuery] = useState("")
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set())
  const [authRequest, setAuthRequest] = useState<AuthRequest | null>(null)

  const isCreator = getUserRole(user) === "creator"

  function openAuth(mode: AuthMode, role: HomeRole = "fan") {
    setAuthRequest({ mode, role })
  }

  function changeTab(next: HomeTab) {
    setTab(next)
    window.scrollTo({ top: 0 })
  }

  function toggleLike(postId: string) {
    if (!user) {
      openAuth("signup")
      return
    }
    setLikedIds((current) => {
      const next = new Set(current)
      if (next.has(postId)) next.delete(postId)
      else next.add(postId)
      return next
    })
  }

  function openCreator(creator: Creator) {
    setQuery(creator.name)
    changeTab("search")
  }

  function exploreCreators() {
    setQuery("")
    changeTab("search")
  }

  return (
    <>
      <HomeHeader
        user={user}
        ready={ready}
        onExplore={exploreCreators}
        onOpenAccount={() => changeTab("account")}
        onLogin={() => openAuth("login")}
        onSignup={() => openAuth("signup")}
      />

      <main className="mx-auto w-full max-w-xl px-4 pb-32 pt-5">
        {tab === "feed" && (
          <FeedView
            likedIds={likedIds}
            showCreatorCta={!isCreator}
            onToggleLike={toggleLike}
            onOpenCreator={openCreator}
            onSeeAll={() => changeTab("trending")}
            onBecomeCreator={() => openAuth("signup", "creator")}
          />
        )}
        {tab === "trending" && <TrendingView onOpenCreator={openCreator} />}
        {tab === "chat" && (
          <ChatView
            loggedIn={Boolean(user)}
            onLogin={() => openAuth("login")}
            onSignup={() => openAuth("signup")}
            onExplore={exploreCreators}
          />
        )}
        {tab === "search" && (
          <SearchView
            query={query}
            likedIds={likedIds}
            onQueryChange={setQuery}
            onToggleLike={toggleLike}
            onOpenCreator={openCreator}
          />
        )}
        {tab === "account" && (
          <AccountView
            user={user}
            ready={ready}
            onLogin={() => openAuth("login")}
            onSignup={() => openAuth("signup")}
          />
        )}
      </main>

      <BottomNav tab={tab} onChange={changeTab} />

      {authRequest && (
        <AuthDialog
          initialMode={authRequest.mode}
          initialRole={authRequest.role}
          onClose={() => setAuthRequest(null)}
        />
      )}
    </>
  )
}
