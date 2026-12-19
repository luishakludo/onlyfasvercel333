"use client"

import { useEffect } from "react"
import { X } from "lucide-react"

type MediaViewerProps = {
  url: string
  kind: "photo" | "video"
  label: string
  onClose: () => void
}

export function MediaViewer({ url, kind, label, onClose }: MediaViewerProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div role="dialog" aria-modal="true" aria-label={label || "Visualizar conteúdo"} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-3" onClick={onClose}>
      {kind === "video" ? (
        <video src={url} controls autoPlay playsInline className="max-h-full max-w-full rounded-xl" onClick={(event) => event.stopPropagation()} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={label} className="max-h-full max-w-full rounded-xl object-contain" onClick={(event) => event.stopPropagation()} />
      )}
      <button type="button" onClick={onClose} aria-label="Fechar" className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white/15 text-white">
        <X className="size-5" aria-hidden="true" />
      </button>
    </div>
  )
}
