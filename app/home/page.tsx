import type { Metadata } from "next"
import { HomeShell } from "@/components/home/home-shell"

export const metadata: Metadata = {
  title: "In Priv | Criadores e conteúdos exclusivos",
  description: "Acompanhe o feed dos criadores, veja suas compras e crie sua conta na In Priv.",
  robots: { index: false, follow: false },
}

export default function HomePage() {
  return <HomeShell />
}
