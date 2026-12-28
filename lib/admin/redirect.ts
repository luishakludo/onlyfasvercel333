import { after } from "next/server"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { REF_PARAM } from "./ref"
import { getAdminConfig, recordEvent } from "./store"

async function getCountry() {
  const requestHeaders = await headers()
  const value = (requestHeaders.get("x-vercel-ip-country") ?? "").trim().toUpperCase()
  return /^[A-Z]{2}$/.test(value) ? value : ""
}

export async function runRedirector(slug: string): Promise<never> {
  const [config, country] = await Promise.all([getAdminConfig(), getCountry()])
  const redirector = config.redirectors.find((r) => r.slug === slug)
  if (!redirector || !redirector.active) notFound()

  const isBrazil = country === "BR"
  const destination = isBrazil ? redirector.brUrl : redirector.intlUrl

  after(() =>
    recordEvent({ type: "visit", kind: "redirect", target: slug, country, dest: isBrazil ? "br" : "intl" }),
  )

  redirect(withRef(destination, slug))
}

// Só links internos recebem a origem; links externos (Telegram etc.) ficam intactos.
function withRef(destination: string, slug: string) {
  if (!destination.startsWith("/") || destination.startsWith("//")) return destination
  const [path, hash = ""] = destination.split("#")
  const url = new URL(path, "http://local")
  url.searchParams.set(REF_PARAM, slug)
  return `${url.pathname}${url.search}${hash ? `#${hash}` : ""}`
}
