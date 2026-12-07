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
    <ul className="home-stagger flex flex-col gap-5">
      {offers.map((offer) => {
        const featured = offer.id === "priv-vip"
        const name = copy.plans[NAME_KEY[offer.id as keyof typeof NAME_KEY] ?? "basic"]

        return (
          <li key={offer.id} className="relative">
            {featured && (
              <span className="absolute -top-3 left-5 z-10 rounded-full bg-ink px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-md">
                {copy.bestSeller}
              </span>
            )}
            <button
              type="button"
              onClick={() => onSelect(offer.id)}
              className={cn(
                "group flex w-full items-center gap-4 rounded-[24px] text-left transition-all duration-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-accent",
                featured
                  ? "plan-vip px-4 pb-5 pt-6 text-white"
                  : "plan-regular px-4 py-4 text-home-ink",
              )}
            >
              {offer.image ? (
                <img
                  src={offer.image}
                  alt=""
                  width={72}
                  height={72}
                  loading="lazy"
                  className={cn(
                    "shrink-0 rounded-2xl object-cover",
                    featured ? "size-[72px] ring-2 ring-white/50" : "size-14",
                  )}
                />
              ) : (
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-home-accent text-[10px] font-black uppercase text-white">
                  {offer.accent}
                </span>
              )}

              {featured ? (
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[18px] font-bold leading-tight">{name}</span>
                  <span className="mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <span className="font-display text-[26px] font-extrabold leading-none">{offer.price}</span>
                    {offer.oldPrice && (
                      <span className="text-[13px] text-white/80 line-through">{offer.oldPrice}</span>
                    )}
                  </span>
                </span>
              ) : (
                <>
                  <span className="min-w-0 flex-1 font-display text-[15px] font-bold leading-tight">{name}</span>
                  <span className="font-display text-[19px] font-extrabold leading-none text-page-price">
                    {offer.price}
                  </span>
                </>
              )}

              <ChevronRight
                className={cn("size-5 shrink-0", featured ? "text-white/85" : "text-home-muted")}
                aria-hidden="true"
              />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
