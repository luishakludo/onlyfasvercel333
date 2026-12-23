import type { PageLook } from "./types"

const BUILTIN_LOOKS: Record<string, PageLook> = {
  page: "page",
  page1: "page",
  page2: "page2",
  page3: "page3",
  page5: "page3",
}

// Visual das páginas In Priv. Páginas criadas no painel guardam o visual escolhido; sem isso, usa o da page3.
export function resolveLook(slug: string, look?: PageLook): PageLook {
  return look ?? BUILTIN_LOOKS[slug] ?? "page3"
}
