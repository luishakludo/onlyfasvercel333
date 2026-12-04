import type { Metadata } from "next"
import { HomeShell } from "@/components/home/home-shell"

export const metadata: Metadata = {
  title: "Privacy | Criadores e conteúdos exclusivos",
  description: "Descubra criadores, acompanhe o feed e crie sua conta na plataforma.",
  robots: { index: false, follow: false },
}

export default function HomePage() {
  return <HomeShell />
}
