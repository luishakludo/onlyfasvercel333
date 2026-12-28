"use client"

import { useEffect } from "react"
import { cleanRef, REF_COOKIE, REF_MAX_AGE_SECONDS, REF_PARAM } from "@/lib/admin/ref"

// Guarda de qual redirecionador a pessoa veio, para o servidor atribuir visitas e vendas a ele.
export function RefCapture() {
  useEffect(() => {
    const ref = cleanRef(new URLSearchParams(window.location.search).get(REF_PARAM))
    if (!ref) return
    document.cookie = `${REF_COOKIE}=${encodeURIComponent(ref)}; path=/; max-age=${REF_MAX_AGE_SECONDS}; samesite=lax`
  }, [])

  return null
}
