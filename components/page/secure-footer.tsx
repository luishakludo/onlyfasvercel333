import { Lock } from "lucide-react"
import { PROFILE_COPY } from "@/lib/page/profile-copy"
import type { PrivLocale } from "@/lib/page/localization"

export function SecureFooter({ locale }: { locale: PrivLocale }) {
  const copy = PROFILE_COPY[locale]

  return (
    <div className="mt-8 flex flex-col items-center gap-3 border-t border-home-ink/10 pt-6">
      <p className="flex items-center gap-2 rounded-full bg-home-mint/60 px-4 py-2 text-[13px] font-bold text-home-mint-ink">
        <Lock className="size-4" aria-hidden="true" />
        {copy.securePayment}
      </p>
      <div className="flex items-center gap-2 text-xs font-medium text-home-muted">
        <span>{copy.poweredBy}</span>
        <img src="/images/stripe-wordmark.svg" alt="Stripe" width={61} height={25} className="h-[22px] w-auto" />
      </div>
    </div>
  )
}
