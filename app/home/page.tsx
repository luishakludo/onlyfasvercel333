import type { Metadata } from "next"
import { HomeShell } from "@/components/home/home-shell"

export const metadata: Metadata = {
  title: "Nova plataforma",
  robots: { index: false, follow: false },
}

export default function HomePage() {
  return <HomeShell />
}
