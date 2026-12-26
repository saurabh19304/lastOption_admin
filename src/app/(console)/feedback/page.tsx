'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { slugifySubjectCode, type FeedbackItem, type FeedbackStatus } from '@/lib/schema'
import { useToast } from '@/components/toast-provider'

export default function FeedbackQueuePage() {
  const { notify } = useToast()
  const [items, setItems] = useState<FeedbackItem[]>([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await fetch('/api/feedback')
        const data = (await res.json()) as { items?: FeedbackItem[] }
        setItems(data.items ?? [])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const updateStatus = async (id: string, status: FeedbackStatus) => {
    try {
      const res = await fetch('/api/feedback', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      })
      const data = (await res.json()) as { item?: FeedbackItem }
      if (res.ok && data.item) {
        setItems((prev) => prev.map((i) => (i.id === id ? data.item! : i)))
        notify(`Marked as ${status}`)
      }
    } catch {
      notify('Could not update status.', 'error')
    }
  }

  const filtered = items.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
          Student Reports
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
          Feedback &amp; Paper Requests
        </h1>
      </div>

      <div className="lo-card flex flex-wrap gap-2 rounded-xl p-3 font-mono text-xs">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="lo-input h-9 rounded-lg px-2.5"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="lo-input h-9 rounded-lg px-2.5"
        >
          <option value="all">All Categories</option>
          <option value="wrong-answer">Wrong Answer</option>
          <option value="missing-pyq">Missing PYQ</option>
          <option value="bug">Bug</option>
          <option value="feature">Feature</option>
        </select>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="lo-card rounded-xl p-8 text-center text-xs text-[var(--lo-muted)]">
            Loading reports...
          </div>
        ) : filtered.length === 0 ? (
          <div className="lo-card rounded-xl p-8 text-center text-xs text-[var(--lo-muted)]">
            No matching feedback items.
          </div>
        ) : (
          filtered.map((item) => (
            <div key={item.id} className="lo-card space-y-3 rounded-xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase">
                  <span
                    className="rounded px-2 py-0.5 font-semibold"
                    style={{
                      backgroundColor:
                        item.status === 'open'
                          ? 'var(--lo-coral-soft)'
                          : item.status === 'resolved'
                            ? 'var(--lo-sage-soft)'
                            : 'var(--lo-elevated)',
                      color:
                        item.status === 'open'
                          ? 'var(--lo-coral)'
                          : item.status === 'resolved'
                            ? 'var(--lo-sage)'
                            : 'var(--lo-muted)',
                    }}
                  >
                    {item.status}
                  </span>
                  <span className="rounded bg-[var(--lo-accent-soft)] px-2 py-0.5 text-[var(--lo-accent)]">
                    {item.category}
                  </span>
                  {item.subjectCode ? (
                    <Link
                      href={`/subjects/${slugifySubjectCode(item.subjectCode)}`}
                      className="inline-flex items-center gap-1 text-[var(--lo-text)] hover:text-[var(--lo-accent)]"
                    >
                      {item.subjectCode}
                      <ArrowRight className="h-2.5 w-2.5" />
                    </Link>
                  ) : null}
                </div>
                <span className="font-mono text-[10px] text-[var(--lo-muted)]">
                  {new Date(item.createdAt).toLocaleDateString('en-IN')}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[var(--lo-text)]">
                {item.message}
              </p>

              <div className="flex flex-wrap gap-2">
                {item.status !== 'resolved' ? (
                  <button
                    type="button"
                    onClick={() => updateStatus(item.id, 'resolved')}
                    className="rounded-lg border border-[var(--lo-border-strong)] px-3 py-1 font-mono text-[11px] text-[var(--lo-sage)] hover:bg-[var(--lo-sage-soft)]"
                  >
                    Resolve
                  </button>
                ) : null}
                {item.status !== 'open' ? (
                  <button
                    type="button"
                    onClick={() => updateStatus(item.id, 'open')}
                    className="rounded-lg border border-[var(--lo-border-strong)] px-3 py-1 font-mono text-[11px] text-[var(--lo-text)]"
                  >
                    Reopen
                  </button>
                ) : null}
                {item.status !== 'dismissed' ? (
                  <button
                    type="button"
                    onClick={() => updateStatus(item.id, 'dismissed')}
                    className="rounded-lg border border-[var(--lo-border-strong)] px-3 py-1 font-mono text-[11px] text-[var(--lo-muted)]"
                  >
                    Dismiss
                  </button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
