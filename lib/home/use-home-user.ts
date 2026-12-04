"use client"

import { useEffect, useState } from "react"
import type { User } from "@supabase/supabase-js"
import { getSupabaseClient } from "@/lib/supabase/client"

export type HomeRole = "fan" | "creator"

export function useHomeUser() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const supabase = getSupabaseClient()
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setUser(data.session?.user ?? null)
      setReady(true)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  return { user, ready }
}

export function getUserName(user: User | null) {
  const meta = user?.user_metadata as { full_name?: string } | undefined
  return meta?.full_name || user?.email?.split("@")[0] || ""
}

export function getUserRole(user: User | null): HomeRole {
  const meta = user?.user_metadata as { role?: string } | undefined
  return meta?.role === "creator" ? "creator" : "fan"
}

export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  const first = parts[0][0] ?? ""
  const second = parts.length > 1 ? parts[parts.length - 1][0] : (parts[0][1] ?? "")
  return (first + second).toUpperCase()
}
