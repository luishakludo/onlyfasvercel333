import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Painel",
  robots: { index: false, follow: false },
}

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return <div className="painel min-h-dvh bg-background font-sans text-foreground">{children}</div>
}
