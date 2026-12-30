'use client'

import { useCallback, useEffect, useState } from 'react'
import { Copy, Loader2, Trash2 } from 'lucide-react'
import { useAdminUser } from '@/components/admin-user-provider'
import { PermissionGate } from '@/components/permission-gate'
import { useToast } from '@/components/toast-provider'
import { ApiClientError, apiFetch } from '@/lib/api-client'
import type { MediaAsset, MediaStatus } from '@/lib/api-types'
import { hasPermission } from '@/lib/permissions'

export default function MediaLibraryPage() {
  return (
    <PermissionGate anyOf={['media.read']}>
      <MediaLibraryInner />
    </PermissionGate>
  )
}

function MediaLibraryInner() {
  const user = useAdminUser()
  const canDelete = hasPermission(user, 'media.delete')
  const { pushToast } = useToast()
  const [statusFilter, setStatusFilter] = useState<'' | MediaStatus>('')
  const [items, setItems] = useState<MediaAsset[]>([])
  const [loading, setLoading] = useState(true)

  const loadMedia = useCallback(async () => {
    setLoading(true)
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : ''
      const data = await apiFetch<{ items: MediaAsset[] }>(`/admin/media${qs}`)
      setItems(data.items)
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to load media', 'error')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, pushToast])

  useEffect(() => {
    void loadMedia()
  }, [loadMedia])

  async function markStatus(assetId: string, status: MediaStatus) {
    try {
      await apiFetch(`/admin/media/${assetId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      pushToast(`Marked ${status}`, 'success')
      void loadMedia()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Update failed', 'error')
    }
  }

  async function handleDelete(assetId: string) {
    try {
      await apiFetch(`/admin/media/${assetId}`, { method: 'DELETE' })
      pushToast('Deleted from R2 & DB', 'success')
      void loadMedia()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Delete failed', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
            Cloudflare R2 Storage
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
            Media Library
          </h1>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as '' | MediaStatus)}
          className="lo-input rounded-lg px-3 py-1.5 text-xs"
        >
          <option value="">All Status</option>
          <option value="pending">pending</option>
          <option value="attached">attached</option>
          <option value="orphaned">orphaned</option>
        </select>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-[var(--lo-muted)]">
          <Loader2 className="mx-auto mb-2 h-4 w-4 animate-spin" />
          Loading media assets...
        </div>
      ) : items.length === 0 ? (
        <div className="lo-card rounded-xl p-10 text-center text-sm text-[var(--lo-muted)]">
          No R2 media assets recorded yet. Upload diagrams or PYQ scans inside any Subject Studio.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((asset) => (
            <article key={asset.id} className="lo-card flex flex-col justify-between rounded-xl p-4">
              <div>
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="uppercase text-[var(--lo-accent)]">{asset.purpose}</span>
                  <span className="uppercase text-[var(--lo-muted)]">{asset.status}</span>
                </div>
                {asset.mimeType.startsWith('image/') ? (
                  <img
                    src={asset.publicUrl}
                    alt={asset.storageKey}
                    className="mt-3 h-36 w-full rounded-lg border border-[var(--lo-border)] bg-[var(--lo-elevated)] object-contain"
                  />
                ) : (
                  <div className="mt-3 flex h-36 items-center justify-center rounded-lg border border-[var(--lo-border)] bg-[var(--lo-elevated)] font-mono text-xs text-[var(--lo-muted)]">
                    PDF Asset
                  </div>
                )}
                <p className="mt-3 truncate font-mono text-[10.5px] text-[var(--lo-text)]">
                  {asset.storageKey}
                </p>
                <p className="font-mono text-[10px] text-[var(--lo-muted)]">
                  {asset.mimeType} · {Math.round(asset.sizeBytes / 1024)} KB
                </p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--lo-border)] pt-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(asset.publicUrl)
                    pushToast('Copied public URL', 'success')
                  }}
                  className="inline-flex items-center gap-1 rounded border border-[var(--lo-border)] px-2 py-1 text-[11px]"
                >
                  <Copy className="h-3 w-3" />
                  Copy URL
                </button>
                {asset.status !== 'orphaned' ? (
                  <button
                    type="button"
                    onClick={() => markStatus(asset.id, 'orphaned')}
                    className="text-[11px] text-[var(--lo-muted)] hover:text-[var(--lo-text)]"
                  >
                    Mark orphaned
                  </button>
                ) : null}
                {canDelete ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(asset.id)}
                    className="ml-auto inline-flex items-center gap-1 text-[11px] text-[var(--lo-coral)]"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
