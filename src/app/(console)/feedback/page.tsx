'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Loader2, Trash2 } from 'lucide-react'
import { useAdminUser } from '@/components/admin-user-provider'
import { PermissionGate } from '@/components/permission-gate'
import { useToast } from '@/components/toast-provider'
import { ApiClientError, apiFetch } from '@/lib/api-client'
import type { FeedbackCategory, FeedbackListResponse, FeedbackStatus } from '@/lib/api-types'
import { hasPermission } from '@/lib/permissions'

export default function FeedbackQueuePage() {
  return (
    <PermissionGate anyOf={['feedback.read']}>
      <FeedbackQueueInner />
    </PermissionGate>
  )
}

function FeedbackQueueInner() {
  const user = useAdminUser()
  const canManage = hasPermission(user, 'feedback.manage')
  const canDelete = hasPermission(user, 'feedback.delete')
  const { pushToast } = useToast()
  const [status, setStatus] = useState<'all' | FeedbackStatus>('open')
  const [category, setCategory] = useState<'' | FeedbackCategory>('')
  const [data, setData] = useState<FeedbackListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [notes, setNotes] = useState<Record<string, string>>({})

  const loadQueue = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ limit: '50' })
      if (status !== 'all') params.set('status', status)
      if (category) params.set('category', category)
      const res = await apiFetch<FeedbackListResponse>(`/admin/feedback?${params.toString()}`)
      setData(res)
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to load feedback', 'error')
    } finally {
      setLoading(false)
    }
  }, [status, category, pushToast])

  useEffect(() => {
    void loadQueue()
  }, [loadQueue])

  async function updateItem(id: string, nextStatus: FeedbackStatus) {
    try {
      await apiFetch(`/admin/feedback/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          adminNote: notes[id] !== undefined ? notes[id] : undefined,
        }),
      })
      pushToast(`Feedback marked ${nextStatus}`, 'success')
      void loadQueue()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Update failed', 'error')
    }
  }

  async function deleteItem(id: string) {
    try {
      await apiFetch(`/admin/feedback/${id}`, { method: 'DELETE' })
      pushToast('Feedback deleted', 'success')
      void loadQueue()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Delete failed', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
            Student Triage
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
            Feedback & Requests Queue
          </h1>
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as '' | FeedbackCategory)}
          className="lo-input rounded-lg px-3 py-1.5 text-xs"
        >
          <option value="">All Categories</option>
          <option value="wrong-answer">wrong-answer</option>
          <option value="missing-pyq">missing-pyq</option>
          <option value="bug">bug</option>
          <option value="feature">feature</option>
          <option value="contact">contact</option>
        </select>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[var(--lo-border)]">
        {(
          [
            ['open', `Open (${data?.counts.open ?? 0})`],
            ['resolved', `Resolved (${data?.counts.resolved ?? 0})`],
            ['dismissed', `Dismissed (${data?.counts.dismissed ?? 0})`],
            ['all', 'All'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setStatus(id)}
            className={`border-b-2 px-4 py-2 text-xs font-medium ${
              status === id
                ? 'border-[var(--lo-accent)] text-[var(--lo-accent)]'
                : 'border-transparent text-[var(--lo-muted)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-[var(--lo-muted)]">
          <Loader2 className="mx-auto mb-2 h-4 w-4 animate-spin" />
          Loading queue...
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="lo-card rounded-xl p-10 text-center text-sm text-[var(--lo-muted)]">
          Queue is clear for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {data.items.map((item) => (
            <article key={item.id} className="lo-card space-y-3 rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                  <span className="rounded bg-[var(--lo-accent-soft)] px-2 py-0.5 uppercase text-[var(--lo-accent)]">
                    {item.category}
                  </span>
                  <span className="uppercase text-[var(--lo-muted)]">{item.status}</span>
                  {item.subjectCode ? (
                    <span className="text-[var(--lo-text)]">{item.subjectCode}</span>
                  ) : null}
                  <span className="text-[var(--lo-muted)]">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
                {item.subject ? (
                  <Link
                    href={`/subjects/${item.subject.slug}`}
                    className="inline-flex items-center gap-1 font-mono text-xs text-[var(--lo-accent)]"
                  >
                    Open {item.subject.code}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                ) : null}
              </div>

              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--lo-text)]">
                {item.message}
              </p>

              {item.reporterEmail ? (
                <p className="font-mono text-[11px] text-[var(--lo-muted)]">
                  From: {item.reporterEmail}
                </p>
              ) : null}

              <input
                value={notes[item.id] ?? item.adminNote ?? ''}
                onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                placeholder="Internal admin note..."
                className="lo-input w-full rounded-lg px-3 py-1.5 text-xs"
              />

              <div className="flex flex-wrap items-center gap-2">
                {item.status !== 'resolved' ? (
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, 'resolved')}
                    className="rounded-lg bg-[var(--lo-sage-soft)] px-3 py-1 text-xs font-medium text-[var(--lo-sage)]"
                  >
                    Resolve
                  </button>
                ) : null}
                {item.status !== 'dismissed' ? (
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, 'dismissed')}
                    className="rounded-lg border border-[var(--lo-border)] px-3 py-1 text-xs text-[var(--lo-muted)]"
                  >
                    Dismiss
                  </button>
                ) : null}
                {item.status !== 'open' ? (
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, 'open')}
                    className="rounded-lg border border-[var(--lo-border)] px-3 py-1 text-xs text-[var(--lo-text)]"
                  >
                    Reopen
                  </button>
                ) : null}
                {canDelete ? (
                  <button
                    type="button"
                    onClick={() => deleteItem(item.id)}
                    className="ml-auto inline-flex items-center gap-1 text-xs text-[var(--lo-coral)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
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
