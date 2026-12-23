import type { PageMedia, SalesPage, TemplateId } from "./types"

export type PrivAssets = {
  coverImage: string
  profileImage: string
  vipDownsellImage: string
  basicDownsellVideo: string
  offerImages: { vip: string; basic: string; exclusive: string }
}

const BLOB = "https://hebbkx1anhila5yf.public.blob.vercel-storage.com"

const en9: PrivAssets = {
  coverImage: `${BLOB}/photo_5102618888402308435_x-Sq51aO1dOYuIzmY0680vX5ENAyztcC.jpg`,
  profileImage: `${BLOB}/photo_5102618888402308436_x-MuUfzG592DTKQ2TvH1U0kvsadd0F3b.jpg`,
  vipDownsellImage: `${BLOB}/photo_5102692130479607016_y-TOJt6Qs82vuor2nqVUaOltvOGiMWBF.jpg`,
  basicDownsellVideo: `${BLOB}/El_mejor_pack_de_esta_deliciosa_brasile%C3%B1a_2026_brasileira_ruiva-p7wVl1yG2ssD4kRo2o52Esa1oW8QIa.mp4`,
  offerImages: {
    vip: "/images/vip-album.png",
    basic: "/images/basic-package.png",
    exclusive: `${BLOB}/image%20%2810%29-Eh0BjwUidyxWt7bT3KyMIJUwUYMMu3.png`,
  },
}

const en5: PrivAssets = {
  ...en9,
  coverImage: "/images/priv-en5-cover.jpg",
  profileImage: "/images/priv-en5-profile.jpg",
}

const en6: PrivAssets = {
  coverImage: `${BLOB}/4936166533197663844-cJ8nMNrFT1biLSzOvJThzRP8AcCt0v.jpg`,
  profileImage: `${BLOB}/790059490_18083216771471493_7120741971286687762_n-SLGBqGlxNyssD7kbPz18TJjJrsny9c.jpg`,
  vipDownsellImage: `${BLOB}/image%20%285%29-eJzUdNRtv0CMdrYRNQac8wpA3DN9Fd.png`,
  basicDownsellVideo: `${BLOB}/document_5073386812244757007_blurred%20%281%29-eDw9XhALRlGLy3jiCCCHMEkoWzgsmu.mp4`,
  offerImages: {
    vip: "/images/priv-en2-vip.png",
    basic: "/images/priv-en2-basic.png",
    exclusive: "/images/exclusive-album.png",
  },
}

export const SLUG_ASSET_OVERRIDES: Record<string, Partial<PrivAssets>> = {
  page2: {
    coverImage: "/images/page2-cover.jpg",
    profileImage: "/images/page2-profile.jpg",
  },
  page3: {
    coverImage: "/images/page3-cover.jpg",
    profileImage: "/images/page3-profile.jpg",
  },
  page5: {
    coverImage: "/images/page3-cover.jpg",
    profileImage: "/images/page3-profile.jpg",
  },
  page4: {
    coverImage: "/images/page3-cover.jpg",
    profileImage: "/images/page3-profile.jpg",
  },
}

export const TEMPLATES: Record<TemplateId, { label: string; assets: PrivAssets }> = {
  "priv-en5": { label: "Visual do priv-en5", assets: en5 },
  "priv-en6": { label: "Visual do priv-en6", assets: en6 },
  "priv-en8": { label: "Visual do priv-en8", assets: en6 },
  "priv-en9": { label: "Visual do priv-en9", assets: en9 },
}

// Mídias padrão de uma página (template + ajustes do endereço). Serve de semente para o banco.
export function defaultAssets(template: TemplateId, slug: string): PrivAssets {
  const base = TEMPLATES[template].assets
  const override = SLUG_ASSET_OVERRIDES[slug] ?? {}
  return { ...base, ...override, offerImages: { ...base.offerImages, ...override.offerImages } }
}

export function defaultMedia(template: TemplateId, slug: string): PageMedia {
  return structuredClone(defaultAssets(template, slug))
}

const filled = (value: string | undefined) => (value && value.trim() ? value.trim() : undefined)

// Mídias finais da página: o que está salvo no banco vence; o que faltar cai no padrão.
export function resolveAssets(page: Pick<SalesPage, "template" | "slug" | "media">): PrivAssets {
  const base = defaultAssets(page.template, page.slug)
  const media = page.media ?? {}
  return {
    coverImage: filled(media.coverImage) ?? base.coverImage,
    profileImage: filled(media.profileImage) ?? base.profileImage,
    vipDownsellImage: filled(media.vipDownsellImage) ?? base.vipDownsellImage,
    basicDownsellVideo: filled(media.basicDownsellVideo) ?? base.basicDownsellVideo,
    offerImages: {
      vip: filled(media.offerImages?.vip) ?? base.offerImages.vip,
      basic: filled(media.offerImages?.basic) ?? base.offerImages.basic,
      exclusive: filled(media.offerImages?.exclusive) ?? base.offerImages.exclusive,
    },
  }
}
