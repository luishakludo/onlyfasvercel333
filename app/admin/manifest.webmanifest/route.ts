export const dynamic = "force-static"

const MANIFEST = {
  id: "/admin/monitoramento",
  name: "Admin - Monitoramento de leads",
  short_name: "Monitor",
  description: "Acompanhe os leads das páginas e receba alertas no celular.",
  start_url: "/admin/monitoramento",
  scope: "/admin/",
  display: "standalone",
  orientation: "portrait",
  background_color: "#ece6da",
  theme_color: "#ece6da",
  lang: "pt-BR",
  icons: [
    { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/pwa/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
  shortcuts: [
    { name: "Monitoramento", url: "/admin/monitoramento" },
    { name: "Aplicativo e notificações", url: "/admin/aplicativo" },
  ],
}

export function GET() {
  return new Response(JSON.stringify(MANIFEST), {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  })
}
