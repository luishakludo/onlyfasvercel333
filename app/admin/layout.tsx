import type { Metadata, Viewport } from "next"
import { Bricolage_Grotesque, Geist } from "next/font/google"
import "./admin.css"

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-admin-display" })
const body = Geist({ subsets: ["latin"], variable: "--font-admin-body" })

export const metadata: Metadata = {
  title: "Admin",
  description: "Controle do site e métricas.",
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: "#ece6da",
  width: "device-width",
  initialScale: 1,
}

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className={`admin-root ${display.variable} ${body.variable}`}>{children}</div>
}
