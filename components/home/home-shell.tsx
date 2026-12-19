"use client"

import { useState } from "react"
import { useAccount } from "@/lib/home/session"
import { AccountView } from "@/components/home/account-view"
import { AuthDialog, type AuthMode } from "@/components/home/auth-dialog"
import { BottomNav, type HomeTab } from "@/components/home/bottom-nav"
import { ChatView } from "@/components/home/chat-view"
import { FeedView } from "@/components/home/feed-view"
import { HomeHeader } from "@/components/home/home-header"
import { SubscriptionsView } from "@/components/home/subscriptions-view"

export function HomeShell() {
  const { account, token, ready, refresh } = useAccount()
  const [tab, setTab] = useState<HomeTab>(() => {
    if (typeof window === "undefined") return "feed"
    const requested = new URLSearchParams(window.location.search).get("tab")
    return requested === "subs" || requested === "chat" || requested === "account" ? requested : "feed"
  })
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set())
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)

  function changeTab(next: HomeTab) {
    setTab(next)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function toggleLike(postId: string) {
    if (!account) {
      setAuthMode("signup")
      return
    }
    setLikedIds((current) => {
      const next = new Set(current)
      if (next.has(postId)) next.delete(postId)
      else next.add(postId)
      return next
    })
  }

  function handleAuthSuccess() {
    setAuthMode(null)
    changeTab("account")
  }

  return (
    <>
      <HomeHeader
        account={account}
        ready={ready}
        onOpenAccount={() => changeTab("account")}
        onLogin={() => setAuthMode("login")}
        onSignup={() => setAuthMode("signup")}
      />

      <main className="mx-auto w-full max-w-xl px-4 pt-5 pb-36">
        <div key={tab} className="home-page">
          {tab === "feed" && <FeedView token={token} likedIds={likedIds} onToggleLike={toggleLike} />}
          {tab === "subs" && (
            <SubscriptionsView
              loggedIn={Boolean(account)}
              token={token}
              onLogin={() => setAuthMode("login")}
              onSignup={() => setAuthMode("signup")}
            />
          )}
          {tab === "chat" && (
            <ChatView
              loggedIn={Boolean(account)}
              onLogin={() => setAuthMode("login")}
              onSignup={() => setAuthMode("signup")}
            />
          )}
          {tab === "account" && (
            <AccountView
              account={account}
              token={token}
              ready={ready}
              onLogin={() => setAuthMode("login")}
              onSignup={() => setAuthMode("signup")}
              onRefresh={() => refresh()}
            />
          )}
        </div>
      </main>

      <BottomNav tab={tab} onChange={changeTab} />

      {authMode && (
        <AuthDialog
          key={authMode}
          initialMode={authMode}
          onClose={() => setAuthMode(null)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </>
  )
}
