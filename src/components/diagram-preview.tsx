'use client'

import { useEffect, useState } from 'react'
import { Maximize2, X } from 'lucide-react'
import type { DiagramAsset } from '@/lib/schema'

export interface DiagramPreviewProps {
  diagram: DiagramAsset
  /** Show side-by-side Dark + Light verification boxes (ideal inside the editor). */
  sideBySide?: boolean
}

export function DiagramPreview({
  diagram,
  sideBySide = false,
}: DiagramPreviewProps) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const renderInner = (mode: 'dark' | 'light') => {
    const isLineArt = diagram.renderMode === 'line-art'
    const isPaper = diagram.renderMode === 'framed-paper'

    const bg = isPaper
      ? '#F7F3EC'
      : mode === 'dark'
        ? '#181310'
        : '#FCFBF8'

    const styleVars =
      mode === 'dark'
        ? ({
            '--lo-text': '#F3ECE2',
            '--lo-muted': '#A89B8C',
            '--lo-accent': '#E0A96D',
            '--lo-accent-soft': 'rgba(224,169,109,0.14)',
            '--lo-accent-border': 'rgba(224,169,109,0.34)',
            '--lo-surface': '#181310',
            '--lo-elevated': '#211A16',
            '--lo-border-strong': 'rgba(243,236,226,0.18)',
          } as React.CSSProperties)
        : ({
            '--lo-text': '#231A14',
            '--lo-muted': '#6E5D50',
            '--lo-accent': '#9A5B25',
            '--lo-accent-soft': 'rgba(154,91,37,0.10)',
            '--lo-accent-border': 'rgba(154,91,37,0.28)',
            '--lo-surface': '#EFE9DF',
            '--lo-elevated': '#FCFBF8',
            '--lo-border-strong': 'rgba(35,26,20,0.18)',
          } as React.CSSProperties)

    return (
      <div
        style={{ backgroundColor: bg, ...styleVars }}
        className="relative overflow-hidden rounded-lg border border-[var(--lo-border)] p-3"
      >
        <span className="mb-1.5 inline-block font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--lo-muted)]">
          {mode === 'dark' ? 'Dark Mode' : 'Light Mode'} · {diagram.renderMode}
        </span>

        {diagram.svgMarkup ? (
          <div
            aria-label={diagram.alt}
            dangerouslySetInnerHTML={{ __html: diagram.svgMarkup }}
            className="w-full overflow-x-auto"
          />
        ) : diagram.src ? (
          <img
            src={diagram.src}
            alt={diagram.alt}
            className="mx-auto max-h-56 w-full object-contain"
            style={
              isLineArt && mode === 'dark'
                ? { filter: 'invert(0.92) hue-rotate(180deg) contrast(1.06)' }
                : undefined
            }
          />
        ) : (
          <div className="flex h-28 items-center justify-center text-xs text-[var(--lo-muted)]">
            Upload an image, paste a URL, or paste inline SVG markup.
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <figure className="lo-elevated rounded-xl p-3">
        <div
          className={
            sideBySide ? 'grid gap-3 md:grid-cols-2' : 'grid gap-3'
          }
        >
          {renderInner('dark')}
          {sideBySide ? renderInner('light') : null}
        </div>
        <figcaption className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <span className="font-semibold text-[var(--lo-text)]">
              {diagram.title}
            </span>{' '}
            <span className="text-[var(--lo-muted)]">— {diagram.caption}</span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--lo-border-strong)] px-2 py-1 font-mono text-[10px] text-[var(--lo-muted)] hover:text-[var(--lo-accent)]"
          >
            <Maximize2 className="h-3 w-3" />
            Zoom
          </button>
        </figcaption>
      </figure>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="lo-card w-full max-w-4xl rounded-2xl p-4 sm:p-6"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[var(--lo-text)]">
                  {diagram.title}
                </p>
                <p className="text-xs text-[var(--lo-muted)]">{diagram.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close diagram zoom"
                className="rounded-lg border border-[var(--lo-border-strong)] p-1.5 text-[var(--lo-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {renderInner('dark')}
              {renderInner('light')}
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
