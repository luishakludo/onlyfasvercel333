import { Poppins } from "next/font/google"

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
})

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${poppins.className} min-h-dvh bg-home-bg text-home-ink`}>{children}</div>
}
