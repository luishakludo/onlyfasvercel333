"use client"

import { ChevronRight } from "lucide-react"
import { PROFILE_COPY } from "@/lib/page/profile-copy"
import type { PrivLocale } from "@/lib/page/localization"
import { cn } from "@/lib/utils"
import { MediaView } from "./media-view"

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
              <span className="absolute -top-2.5 left-4 z-10 rounded-full bg-home-mint px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-home-mint-ink shadow-[0_4px_10px_-4px_rgba(13,90,48,0.4)]">
                {copy.bestSeller}
              </span>
            )}
            <button
              type="button"
              onClick={() => onSelect(offer.id)}
              className={cn(
                "group flex w-full items-center rounded-[22px] text-left transition-all duration-300 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-accent",
                featured
                  ? "plan-vip gap-3 px-3.5 pb-3.5 pt-5 text-white"
                  : "plan-regular gap-3.5 px-3.5 py-3.5 text-home-ink",
              )}
            >
              {offer.image ? (
                <MediaView
                  src={offer.image}
                  width={60}
                  height={60}
                  autoPlay
                  className={cn(
                    "shrink-0 rounded-xl object-cover",
                    featured ? "size-[56px] ring-2 ring-white/50 min-[340px]:size-[60px]" : "size-12 min-[340px]:size-14",
                  )}
                />
              ) : (
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-home-accent text-[10px] font-black uppercase text-white">
                  {offer.accent}
                </span>
              )}

              {featured ? (
                <span className="flex min-w-0 flex-1 flex-col gap-1 min-[340px]:flex-row min-[340px]:items-center min-[340px]:justify-between min-[340px]:gap-3">
                  <span className="min-w-0 font-display text-[16px] font-bold leading-tight">{name}</span>
                  <span className="flex shrink-0 flex-col whitespace-nowrap min-[340px]:items-end">
                    <span className="font-display text-[20px] font-extrabold leading-none min-[340px]:text-[22px]">
                      {offer.price}
                    </span>
                    {offer.oldPrice && (
                      <span className="mt-1 text-[12px] leading-none text-white/80 line-through">{offer.oldPrice}</span>
                    )}
                  </span>
                </span>
              ) : (
                <span className="flex min-w-0 flex-1 flex-col gap-1 min-[340px]:flex-row min-[340px]:items-center min-[340px]:justify-between min-[340px]:gap-3">
                  <span className="min-w-0 font-display text-[15px] font-bold leading-tight">{name}</span>
                  <span className="shrink-0 whitespace-nowrap font-display text-[18px] font-extrabold leading-none text-page-price min-[340px]:text-[19px]">
                    {offer.price}
                  </span>
                </span>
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
