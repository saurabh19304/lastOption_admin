'use client'

import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'

export interface UploadDropzoneProps {
  accept: string
  multiple?: boolean
  disabled?: boolean
  label: string
  hint?: string
  onFiles: (files: File[]) => void
}

function matchesAccept(file: File, accept: string): boolean {
  const allowed = accept
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
  if (allowed.length === 0) return true
  const type = file.type.toLowerCase()
  return allowed.some((rule) => {
    if (rule.endsWith('/*')) {
      return type.startsWith(rule.slice(0, -1))
    }
    if (rule.startsWith('.')) {
      return file.name.toLowerCase().endsWith(rule)
    }
    return type === rule
  })
}

function normalizePastedFile(file: File): File {
  if (file.name && file.name !== 'image.png') return file
  const ext = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/webp' ? 'webp' : file.type === 'application/pdf' ? 'pdf' : 'png'
  return new File([file], `paste-${Date.now()}.${ext}`, { type: file.type })
}

export function UploadDropzone({
  accept,
  multiple = false,
  disabled = false,
  label,
  hint = 'Click, drag & drop, or press Ctrl+V to paste',
  onFiles,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [dragging, setDragging] = useState(false)

  function emitFiles(rawList: File[]) {
    if (disabled) return
    const filtered = rawList.filter((f) => matchesAccept(f, accept))
    if (filtered.length === 0) return
    onFiles(multiple ? filtered : filtered.slice(0, 1))
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    e.stopPropagation()
    setDragging(false)
    emitFiles(Array.from(e.dataTransfer.files))
  }

  function handlePaste(e: React.ClipboardEvent<HTMLDivElement>) {
    const pasted: File[] = []
    for (const item of Array.from(e.clipboardData.items)) {
      if (item.kind !== 'file') continue
      const file = item.getAsFile()
      if (file) pasted.push(normalizePastedFile(file))
    }
    if (pasted.length > 0) {
      e.preventDefault()
      emitFiles(pasted)
    }
  }

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      onClick={() => {
        if (!disabled) inputRef.current?.click()
      }}
      onKeyDown={(e) => {
        if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          inputRef.current?.click()
        }
      }}
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onPaste={handlePaste}
      className={`flex cursor-pointer flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-2.5 text-left transition-colors focus:outline-none focus:ring-1 focus:ring-[var(--lo-accent)] ${
        dragging
          ? 'border-[var(--lo-accent)] bg-[var(--lo-accent-soft)]'
          : 'border-[var(--lo-border-strong)] hover:border-[var(--lo-accent-border)]'
      } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
    >
      <div className="flex items-center gap-2">
        <Upload className="h-3.5 w-3.5 shrink-0 text-[var(--lo-accent)]" />
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--lo-text)]">{label}</p>
          <p className="font-mono text-[10px] text-[var(--lo-muted)]">{hint}</p>
        </div>
      </div>
      <span className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
        {multiple ? 'Multi-file' : 'Single file'}
      </span>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="hidden"
        onChange={(e) => {
          if (e.target.files) emitFiles(Array.from(e.target.files))
          e.target.value = ''
        }}
      />
    </div>
  )
}
