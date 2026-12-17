import type { Metadata } from "next"
import { headers } from "next/headers"
import { AgeGate, type GateLocale } from "./age-gate"

function getPreferredLocale(acceptLanguage: string | null): GateLocale {
  const preferences = (acceptLanguage ?? "")
    .split(",")
    .map((preference) => {
      const [language, quality] = preference.trim().split(";q=")
      return {
        language: language.toLowerCase(),
        quality: quality ? Number.parseFloat(quality) : 1,
      }
    })
    .sort((a, b) => b.quality - a.quality)

  const supportedPreference = preferences.find(
    ({ language }) => language.startsWith("en") || language.startsWith("pt"),
  )

  return supportedPreference?.language.startsWith("en") ? "en" : "pt"
}

export const metadata: Metadata = {
  title: "Confirmação de idade",
  description: "Confirme sua idade para continuar.",
  robots: { index: false, follow: false },
}

export default async function AgeGatePage() {
  const requestHeaders = await headers()
  const locale = getPreferredLocale(requestHeaders.get("accept-language"))

  return <AgeGate locale={locale} />
}
