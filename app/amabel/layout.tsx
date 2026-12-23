import type { Metadata, Viewport } from "next"
import { Bricolage_Grotesque, Geist } from "next/font/google"
import "../admin/admin.css"

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-admin-display" })
const body = Geist({ subsets: ["latin"], variable: "--font-admin-body" })

export const metadata: Metadata = {
  title: "Métricas",
  description: "Acompanhe os números da sua página.",
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: "#ece6da",
  width: "device-width",
  initialScale: 1,
}

export default function AmabelLayout({ children }: { children: React.ReactNode }) {
  return <div className={`admin-root ${display.variable} ${body.variable}`}>{children}</div>
}
