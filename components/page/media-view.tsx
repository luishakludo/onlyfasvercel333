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
  /** Toca sozinho (mudo, em loop) mantendo os controles para o usuário ativar o som. */
  autoPlay?: boolean
}

// Mostra imagem ou vídeo conforme o arquivo salvo no painel.
export function MediaView({ src, alt = "", className, width, height, controls = false, autoPlay = false }: MediaViewProps) {
  if (isVideoUrl(src)) {
    // Miniaturas (sem controles) mostram só o primeiro quadro; a visualização grande tem player completo, com som e sem loop.
    const frameSrc = src.includes("#") ? src : `${src}#t=0.1`
    return (
      <video
        key={src}
        src={controls ? src : frameSrc}
        width={width}
        height={height}
        className={className}
        controls={controls}
        playsInline
        preload={autoPlay ? "auto" : "metadata"}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        {...(autoPlay ? { autoPlay: true, loop: true } : {})}
        {...(controls && !autoPlay ? {} : { muted: true })}
      />
    )
  }

  return <img src={src} alt={alt} width={width} height={height} loading="lazy" className={className} />
}
