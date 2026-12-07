"use client"

import { ChevronRight } from "lucide-react"
import { PROFILE_COPY } from "@/lib/page/profile-copy"
import type { PrivLocale } from "@/lib/page/localization"
import { cn } from "@/lib/utils"

export type PlanItem = {
  id: string
  accent: string
  image?: string
  price: string
  oldPrice?: string
}

type PlanListProps = {
  offers: PlanItem[]
  locale: PrivLocale
  onSelect: (id: string) => void
}

const NAME_KEY = { "priv-vip": "vip", "priv-basic": "basic", "priv-exclusive": "exclusive" } as const

export function PlanList({ offers, locale, onSelect }: PlanListProps) {
  const copy = PROFILE_COPY[locale]

  return (
    <ul className="home-stagger flex flex-col gap-3.5">
      {offers.map((offer) => {
        const featured = offer.id === "priv-vip"
        const name = copy.plans[NAME_KEY[offer.id as keyof typeof NAME_KEY] ?? "basic"]

        return (
          <li key={offer.id} className="relative">
            {featured && (
              <span className="absolute -top-2.5 left-4 z-10 rounded-full bg-ink px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-md">
                {copy.bestSeller}
              </span>
            )}
            <button
              type="button"
              onClick={() => onSelect(offer.id)}
              className={cn(
                "group flex w-full items-center gap-3 rounded-[22px] text-left transition-all duration-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-accent",
                featured
                  ? "plan-vip px-3.5 py-4 text-white"
                  : "plan-regular px-3 py-3 text-home-ink",
              )}
            >
              {offer.image ? (
                <img
                  src={offer.image}
                  alt=""
                  width={64}
                  height={64}
                  loading="lazy"
                  className={cn(
                    "shrink-0 rounded-2xl object-cover",
                    featured ? "size-16 ring-2 ring-white/50" : "size-12",
                  )}
                />
              ) : (
                <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-home-accent text-[10px] font-black uppercase text-white">
                  {offer.accent}
                </span>
              )}

              <span className="min-w-0 flex-1">
                <span className={cn("block font-display font-bold leading-tight", featured ? "text-[17px]" : "text-[15px]")}>
                  {name}
                </span>
                {offer.oldPrice && (
                  <span className={cn("mt-0.5 block text-[13px] line-through", featured ? "text-white/75" : "text-home-muted")}>
                    {offer.oldPrice}
                  </span>
                )}
              </span>

              <span
                className={cn(
                  "flex shrink-0 items-center gap-1 font-display font-extrabold leading-none",
                  featured ? "text-[22px]" : "text-[17px] text-home-accent-deep",
                )}
              >
                {offer.price}
                <ChevronRight className={cn("size-4", featured ? "text-white/80" : "text-home-muted")} aria-hidden="true" />
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
