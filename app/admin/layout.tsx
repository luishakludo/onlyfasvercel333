import type { Metadata, Viewport } from "next"
import { Bricolage_Grotesque, Geist } from "next/font/google"
import "./admin.css"

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-admin-display" })
const body = Geist({ subsets: ["latin"], variable: "--font-admin-body" })

export const metadata: Metadata = {
  title: "Admin",
  description: "Controle do site e métricas.",
  robots: { index: false, follow: false },
  manifest: "/admin/manifest.webmanifest",
  icons: { apple: "/pwa/apple-touch-icon.png", icon: "/pwa/icon-192.png" },
  appleWebApp: { capable: true, title: "Monitor", statusBarStyle: "default" },
}

export const viewport: Viewport = {
  themeColor: "#ece6da",
  width: "device-width",
  initialScale: 1,
}

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className={`admin-root ${display.variable} ${body.variable}`}>{children}</div>
}
