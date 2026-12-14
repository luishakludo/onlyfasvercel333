import { cn } from "@/lib/utils"

export function DefaultAvatar({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label="Foto de perfil padrão"
      className={cn("shrink-0 rounded-full", className)}
    >
      <rect width="100" height="100" className="fill-home-muted/25" />
      <circle cx="50" cy="39" r="17" className="fill-home-surface" />
      <path d="M17 100c0-19 14.5-32 33-32s33 13 33 32z" className="fill-home-surface" />
    </svg>
  )
}
