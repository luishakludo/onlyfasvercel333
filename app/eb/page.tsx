import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Continue?",
  description: "Choose whether you would like to continue.",
  robots: { index: false, follow: false },
}

export default function EbPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-6 py-12 text-zinc-50">
      <section className="flex w-full max-w-lg flex-col items-center gap-8 text-center">
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          Would you like to continue?
        </h1>
        <nav aria-label="Continue options" className="flex w-full max-w-sm flex-col gap-4 sm:flex-row">
          <Link
            href="/page2"
            className="flex min-h-14 flex-1 items-center justify-center rounded-xl bg-emerald-600 px-8 py-4 text-base font-semibold text-white transition-colors hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            YES
          </Link>
          <Link
            href="/page2"
            className="flex min-h-14 flex-1 items-center justify-center rounded-xl bg-rose-600 px-8 py-4 text-base font-semibold text-white transition-colors hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
          >
            NO
          </Link>
        </nav>
      </section>
    </main>
  )
}
