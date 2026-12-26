'use client'

import { useEffect, useState } from 'react'
import { Maximize2, X } from 'lucide-react'
import type { DiagramRenderMode } from '@/lib/api-types'

export interface DiagramPreviewProps {
  title: string
  alt: string
  caption?: string
  src?: string | null
  svgMarkup?: string | null
  renderMode: DiagramRenderMode
}

export function DiagramPreview({
  title,
  alt,
  caption,
  src,
  svgMarkup,
  renderMode,
}: DiagramPreviewProps) {
  const [zoomed, setZoomed] = useState(false)

  useEffect(() => {
    if (!zoomed) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomed(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [zoomed])

  function renderVisual(mode: 'dark' | 'light') {
    const isDark = mode === 'dark'
    const bg =
      renderMode === 'framed-paper'
        ? '#FCFBF8'
        : isDark
          ? '#181310'
          : '#FCFBF8'
    const color = isDark && renderMode !== 'framed-paper' ? '#F3ECE2' : '#231A14'
    const invertImg = isDark && renderMode === 'line-art'

    return (
      <div
        className="flex min-h-[120px] items-center justify-center rounded-lg border border-[var(--lo-border)] p-4"
        style={{ backgroundColor: bg, color }}
      >
        {svgMarkup ? (
          <div
            className="w-full max-w-full overflow-x-auto [&_svg]:mx-auto [&_svg]:max-h-40 [&_svg]:w-auto"
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />
        ) : src ? (
          <img
            src={src}
            alt={alt}
            className="max-h-40 w-auto rounded object-contain"
            style={
              invertImg
                ? { filter: 'invert(0.92) hue-rotate(180deg) contrast(1.06)' }
                : undefined
            }
          />
        ) : (
          <p className="font-mono text-[11px] opacity-60">No SVG or image source yet</p>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[var(--lo-text)]">{title}</p>
          {caption ? <p className="text-[11px] text-[var(--lo-muted)]">{caption}</p> : null}
        </div>
        <button
          type="button"
          onClick={() => setZoomed(true)}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--lo-border)] px-2 font-mono text-[10px] text-[var(--lo-muted)] hover:text-[var(--lo-text)]"
        >
          <Maximize2 className="h-3 w-3" />
          Zoom
        </button>
      </div>

      {/* Dual-theme side-by-side verification */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
            Dark Mode ({renderMode})
          </span>
          {renderVisual('dark')}
        </div>
        <div className="space-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
            Light Mode ({renderMode})
          </span>
          {renderVisual('light')}
        </div>
      </div>

      {zoomed ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-xs"
          onClick={() => setZoomed(false)}
        >
          <div
            className="lo-card relative w-full max-w-4xl space-y-4 rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--lo-text)]">{title}</h3>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                aria-label="Close lightbox"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--lo-border)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {renderVisual('dark')}
              {renderVisual('light')}
            </div>
            {caption ? <p className="text-xs text-[var(--lo-muted)]">{caption}</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
