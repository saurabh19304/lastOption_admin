'use client'

import type { ApiErrorEnvelope, MediaPurpose, PresignResponse } from './api-types'

export class ApiClientError extends Error {
  public readonly status: number
  public readonly code: string
  public readonly details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type') && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json')
  }

  const res = await fetch(`/api/v1${normalizedPath}`, {
    ...init,
    headers,
    credentials: 'include',
  })

  if (res.status === 401 && typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.href = '/login'
    throw new ApiClientError(401, 'UNAUTHORIZED', 'Session expired. Redirecting to login.')
  }

  if (!res.ok) {
    const raw = (await res.json().catch(() => null)) as ApiErrorEnvelope | null
    const code = raw?.error?.code ?? `HTTP_${res.status}`
    const message = raw?.error?.message ?? `Request failed (${res.status})`
    throw new ApiClientError(res.status, code, message, raw?.error?.details)
  }

  if (res.status === 204) {
    return undefined as T
  }

  return (await res.json()) as T
}

const MAX_IMAGE_DIMENSION = 1600
const WEBP_QUALITY = 0.8

async function compressImageForUpload(file: File): Promise<File> {
  if (
    typeof window === 'undefined' ||
    !file.type.startsWith('image/') ||
    file.type === 'image/svg+xml'
  ) {
    return file
  }

  // Skip already-tiny files (< 120 KB) so we don't waste CPU or degrade crisp diagrams.
  if (file.size < 120 * 1024) {
    return file
  }

  try {
    const bitmap = await createImageBitmap(file)
    const longest = Math.max(bitmap.width, bitmap.height)
    const scale = longest > MAX_IMAGE_DIMENSION ? MAX_IMAGE_DIMENSION / longest : 1
    const targetWidth = Math.max(1, Math.round(bitmap.width * scale))
    const targetHeight = Math.max(1, Math.round(bitmap.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      bitmap.close()
      return file
    }

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight)
    bitmap.close()

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', WEBP_QUALITY),
    )
    if (!blob || blob.size >= file.size) {
      return file
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload'
    return new File([blob], `${baseName}.webp`, {
      type: 'image/webp',
      lastModified: Date.now(),
    })
  } catch {
    // Graceful fallback: upload original file if browser canvas decoding fails.
    return file
  }
}

export async function uploadFileToR2(
  file: File,
  purpose: MediaPurpose,
  subjectSlug?: string,
): Promise<{ assetId: string; storageKey: string; publicUrl: string }> {
  const readyFile = await compressImageForUpload(file)

  const presigned = await apiFetch<PresignResponse>('/admin/media/presign', {
    method: 'POST',
    body: JSON.stringify({
      purpose,
      mimeType: readyFile.type,
      sizeBytes: readyFile.size,
      subjectSlug,
    }),
  })

  const uploadRes = await fetch(presigned.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': readyFile.type },
    body: readyFile,
  })

  if (!uploadRes.ok) {
    throw new ApiClientError(
      uploadRes.status,
      'R2_UPLOAD_FAILED',
      `Direct upload failed with HTTP ${uploadRes.status}`,
    )
  }

  return {
    assetId: presigned.assetId,
    storageKey: presigned.storageKey,
    publicUrl: presigned.publicUrl,
  }
}

export function slugifyCode(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
}
