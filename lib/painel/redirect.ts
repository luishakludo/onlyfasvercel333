import { after } from "next/server"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { getPainelConfig, recordEvent } from "./store"

async function getCountry() {
  const requestHeaders = await headers()
  const value = (requestHeaders.get("x-vercel-ip-country") ?? "").trim().toUpperCase()
  return /^[A-Z]{2}$/.test(value) ? value : ""
}

export async function runRedirector(slug: string): Promise<never> {
  const [config, country] = await Promise.all([getPainelConfig(), getCountry()])
  const redirector = config.redirectors.find((r) => r.slug === slug)
  if (!redirector || !redirector.active) notFound()

  const isBrazil = country === "BR"
  const destination = isBrazil ? redirector.brUrl : redirector.intlUrl

  after(() =>
    recordEvent({ type: "visit", kind: "redirect", target: slug, country, dest: isBrazil ? "br" : "intl" }),
  )

  redirect(destination)
}
