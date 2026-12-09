"use client"

const VIDEO_PATTERN = /\.(mp4|webm|mov|m4v)(\?|#|$)/i

export function isVideoUrl(url: string | undefined): boolean {
  return Boolean(url && VIDEO_PATTERN.test(url))
}

type MediaViewProps = {
  src: string
  alt?: string
  className?: string
  width?: number
  height?: number
  controls?: boolean
}

// Mostra imagem ou vídeo conforme o arquivo salvo no painel.
export function MediaView({ src, alt = "", className, width, height, controls = false }: MediaViewProps) {
  if (isVideoUrl(src)) {
    return (
      <video
        key={src}
        src={src}
        width={width}
        height={height}
        className={className}
        autoPlay
        muted
        loop
        playsInline
        controls={controls}
        preload="metadata"
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
      />
    )
  }

  return <img src={src} alt={alt} width={width} height={height} loading="lazy" className={className} />
}
