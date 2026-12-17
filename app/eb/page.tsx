import type { Metadata } from "next"
import { AgeGate } from "./age-gate"

export const metadata: Metadata = {
  title: "Confirmação de idade",
  description: "Confirme sua idade para continuar.",
  robots: { index: false, follow: false },
}

export default function AgeGatePage() {
  return <AgeGate />
}
