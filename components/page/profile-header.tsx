"use client"

import { BadgeCheck, Clapperboard, Images, Users } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CREATOR, PROFILE_COPY, type Creator } from "@/lib/page/profile-copy"
import type { PrivLocale } from "@/lib/page/localization"

type ProfileHeaderProps = {
  coverImage: string
  profileImage: string
  locale: PrivLocale
  intlLocale: string
  bio: string
  creator?: Creator
}

export function ProfileHeader({ coverImage, profileImage, locale, intlLocale, bio, creator = CREATOR }: ProfileHeaderProps) {
  const copy = PROFILE_COPY[locale]
  const verifiedBody =
    creator.name === CREATOR.name ? copy.verifiedBody : copy.verifiedBody.replace(/Natally|नैटली/, creator.name.split(" ")[0])
  const compact = new Intl.NumberFormat(intlLocale, { notation: "compact", maximumFractionDigits: 1 })
  const stats = [
    { value: compact.format(CREATOR.followers), label: copy.followers, Icon: Users },
    { value: String(CREATOR.photos), label: copy.photos, Icon: Images },
    { value: String(CREATOR.videos), label: copy.videos, Icon: Clapperboard },
  ]

  return (
    <div>
      <div className="relative h-32 overflow-hidden bg-home-bg sm:h-40">
        <img
          src={coverImage}
          alt=""
          width={720}
          height={160}
          fetchPriority="high"
          className="h-full w-full -scale-x-100 object-cover object-left sm:object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" />
      </div>

      <div className="relative px-4 pb-1 min-[340px]:px-6 sm:px-8">
        <div className="flex items-start gap-2 min-[340px]:gap-3 sm:gap-5">
          <div className="-mt-10 shrink-0 rounded-full bg-gradient-to-tr from-[#ff8a2b] via-[#f26a1b] to-[#ffb36b] p-[3px] shadow-[0_10px_24px_-10px_rgba(242,106,27,0.7)] min-[340px]:-mt-11 sm:-mt-12">
            <img
              src={profileImage}
              alt={creator.name}
              width={96}
              height={96}
              className="size-[68px] rounded-full border-[3px] border-card object-cover min-[340px]:size-20 min-[340px]:border-4 sm:size-24"
            />
          </div>

          <dl className="grid min-w-0 flex-1 grid-cols-3 gap-2 pt-3 text-center min-[340px]:gap-1">
            {stats.map((stat) => (
              <div key={stat.label} className="min-w-0">
                <dt className="sr-only">{stat.label}</dt>
                <dd className="flex items-center justify-center gap-1 whitespace-nowrap font-display text-[15px] font-extrabold leading-none min-[340px]:text-base sm:text-xl">
                  <stat.Icon className="hidden size-3.5 shrink-0 text-home-accent min-[340px]:block sm:size-4" aria-hidden="true" />
                  {stat.value}
                </dd>
                <p className="mt-1.5 truncate text-[11px] text-home-muted min-[340px]:text-xs sm:text-[13px]">{stat.label}</p>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-5 flex items-center gap-1.5">
          <h1 className="font-display text-[22px] font-extrabold leading-tight tracking-tight sm:text-2xl">{creator.name}</h1>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={copy.verifiedLabel}
                className="flex size-7 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-home-verified"
              >
                <BadgeCheck className="size-6 fill-home-verified text-white" aria-hidden="true" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" sideOffset={8} className="w-64 rounded-2xl border-home-accent/20 bg-card p-4 text-home-ink shadow-xl">
              <div className="flex items-start gap-3">
                <BadgeCheck className="size-7 shrink-0 fill-home-verified text-white" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold leading-snug">{copy.verifiedTitle}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-home-muted">{verifiedBody}</p>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <p className="text-sm text-home-muted">@{creator.handle}</p>
        <p className="mt-3 text-[15px] font-medium leading-relaxed whitespace-pre-line text-pretty">{bio}</p>
      </div>
    </div>
  )
}
