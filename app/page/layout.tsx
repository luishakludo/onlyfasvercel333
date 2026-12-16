import { Bricolage_Grotesque, DM_Sans } from "next/font/google"

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  weight: ["600", "700", "800"],
})

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dmsans",
})

export default function SalesPageLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${bricolage.variable} ${dmSans.variable} page-canvas min-h-dvh font-panel text-home-ink`}>
      {children}
    </div>
  )
}
