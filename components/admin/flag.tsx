import type { ComponentType, SVGProps } from "react"
import * as Flags from "country-flag-icons/react/3x2"
import { Globe } from "lucide-react"
import { cn } from "@/lib/utils"

type FlagSvg = ComponentType<SVGProps<SVGSVGElement>>

const FLAGS = Flags as unknown as Record<string, FlagSvg | undefined>

/** Bandeira do país em SVG. Código desconhecido mostra um globo neutro. */
export function Flag({ code, className }: { code: string; className?: string }) {
  const key = code?.length === 2 ? code.toUpperCase() : ""
  const Svg = key ? FLAGS[key] : undefined

  return (
    <span
      className={cn(
        "inline-flex h-5 w-7 shrink-0 items-center justify-center overflow-hidden rounded-[5px] bg-ink/5 shadow-[0_0_0_1px_rgba(42,38,32,0.1),0_1px_2px_rgba(70,55,30,0.15)]",
        className,
      )}
      aria-hidden="true"
    >
      {Svg ? <Svg className="size-full object-cover" preserveAspectRatio="xMidYMid slice" /> : <Globe className="size-3.5 text-ink/45" />}
    </span>
  )
}
