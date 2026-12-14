import { PROFILE_COPY } from "@/lib/page/profile-copy"
import type { PrivLocale } from "@/lib/page/localization"

export function SecureFooter({ locale }: { locale: PrivLocale }) {
  const copy = PROFILE_COPY[locale]

  return (
    <div className="mt-8 flex items-center justify-center gap-2 border-t border-home-ink/10 pt-6 text-xs font-medium text-home-muted">
      <span>{copy.poweredBy}</span>
      <img src="/images/stripe-wordmark.svg" alt="Stripe" width={61} height={25} className="h-[22px] w-auto" />
    </div>
  )
}
