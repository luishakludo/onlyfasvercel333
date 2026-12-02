import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Painel",
  robots: { index: false, follow: false },
}

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return <div className="painel analytics-app min-h-dvh font-sans text-[#10233f]">{children}</div>
}
