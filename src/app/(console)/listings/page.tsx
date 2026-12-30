'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Plus, Save, Trash2 } from 'lucide-react'
import { PermissionGate } from '@/components/permission-gate'
import { useToast } from '@/components/toast-provider'
import { ApiClientError, apiFetch } from '@/lib/api-client'
import {
  RGPV_BRANCHES,
  type AdminSubjectSummary,
  type FeaturedListingRow,
  type ListingSlot,
  type TimetableEntry,
} from '@/lib/api-types'

const SLOT_OPTIONS: Array<{ value: ListingSlot; label: string }> = [
  { value: 'popular_now', label: 'Popular Right Now' },
  { value: 'recently_indexed', label: 'Recently Indexed' },
  { value: 'featured_hub', label: 'Featured Hub' },
]

export default function ListingsAndTimetablePage() {
  return (
    <PermissionGate anyOf={['listings.manage', 'timetable.manage']}>
      <ListingsAndTimetableInner />
    </PermissionGate>
  )
}

function ListingsAndTimetableInner() {
  const { pushToast } = useToast()
  const [tab, setTab] = useState<'listings' | 'timetable'>('listings')
  const [loading, setLoading] = useState(true)

  // Listings state
  const [slot, setSlot] = useState<ListingSlot>('popular_now')
  const [allListings, setAllListings] = useState<FeaturedListingRow[]>([])
  const [allSubjects, setAllSubjects] = useState<AdminSubjectSummary[]>([])
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [customBadge, setCustomBadge] = useState('')

  // Timetable state
  const [entries, setEntries] = useState<TimetableEntry[]>([])
  const [ttBranch, setTtBranch] = useState('cse')
  const [ttSem, setTtSem] = useState(7)
  const [ttCode, setTtCode] = useState('')
  const [ttTitle, setTtTitle] = useState('')
  const [ttDate, setTtDate] = useState('2027-01-15T04:30')
  const [ttTime, setTtTime] = useState('10:00 AM - 01:00 PM')
  const [ttCycle, setTtCycle] = useState('Dec 2026')

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [listingData, subjectData, timetableData] = await Promise.all([
        apiFetch<{ items: FeaturedListingRow[] }>('/admin/listings'),
        apiFetch<{ items: AdminSubjectSummary[] }>('/admin/subjects?status=published&limit=100'),
        apiFetch<{ entries: TimetableEntry[] }>('/admin/timetable'),
      ])
      setAllListings(listingData.items)
      setAllSubjects(subjectData.items)
      setEntries(timetableData.entries)
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to load data', 'error')
    } finally {
      setLoading(false)
    }
  }, [pushToast])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const slotItems = allListings
    .filter((row) => row.slot === slot)
    .sort((a, b) => a.sortOrder - b.sortOrder)

  async function saveSlot(nextRows: FeaturedListingRow[]) {
    try {
      await apiFetch(`/admin/listings/${slot}`, {
        method: 'PUT',
        body: JSON.stringify({
          items: nextRows.map((row, idx) => ({
            subjectId: row.subjectId,
            customBadge: row.customBadge,
            sortOrder: idx,
            isActive: row.isActive,
          })),
        }),
      })
      pushToast(`Saved ${slot} & purged frontend listings cache`, 'success')
      void loadAll()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to save slot', 'error')
    }
  }

  function addToSlot() {
    const subj = allSubjects.find((s) => s.id === selectedSubjectId)
    if (!subj) return
    if (slotItems.some((row) => row.subjectId === subj.id)) {
      pushToast('Subject is already in this slot', 'error')
      return
    }
    const next: FeaturedListingRow = {
      id: `temp-${subj.id}`,
      slot,
      subjectId: subj.id,
      customBadge: customBadge.trim() || null,
      sortOrder: slotItems.length,
      isActive: true,
      subjectSlug: subj.slug,
      subjectCode: subj.code,
      subjectTitle: subj.title,
      subjectStatus: subj.status,
    }
    setAllListings((prev) => [...prev, next])
    setSelectedSubjectId('')
    setCustomBadge('')
  }

  async function handleCreateTimetable(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    try {
      await apiFetch('/admin/timetable', {
        method: 'POST',
        body: JSON.stringify({
          branchSlug: ttBranch,
          semester: ttSem,
          subjectCode: ttCode.trim().toUpperCase(),
          subjectTitle: ttTitle.trim(),
          examDate: new Date(ttDate).toISOString(),
          sessionTime: ttTime.trim(),
          examCycle: ttCycle.trim(),
          isActive: true,
        }),
      })
      setTtCode('')
      setTtTitle('')
      pushToast('Timetable entry added', 'success')
      void loadAll()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to add entry', 'error')
    }
  }

  async function handleDeleteTimetable(id: string) {
    try {
      await apiFetch(`/admin/timetable/${id}`, { method: 'DELETE' })
      pushToast('Timetable entry deleted', 'success')
      void loadAll()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Delete failed', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
          Frontend Surface Control
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
          Listings & Exam Timetable
        </h1>
      </div>

      <div className="flex gap-1 border-b border-[var(--lo-border)]">
        <button
          type="button"
          onClick={() => setTab('listings')}
          className={`border-b-2 px-4 py-2 text-xs font-medium ${
            tab === 'listings'
              ? 'border-[var(--lo-accent)] text-[var(--lo-accent)]'
              : 'border-transparent text-[var(--lo-muted)]'
          }`}
        >
          Featured Listings
        </button>
        <button
          type="button"
          onClick={() => setTab('timetable')}
          className={`border-b-2 px-4 py-2 text-xs font-medium ${
            tab === 'timetable'
              ? 'border-[var(--lo-accent)] text-[var(--lo-accent)]'
              : 'border-transparent text-[var(--lo-muted)]'
          }`}
        >
          Exam Timetable ({entries.length})
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-[var(--lo-muted)]">
          <Loader2 className="mx-auto mb-2 h-4 w-4 animate-spin" />
          Loading...
        </div>
      ) : tab === 'listings' ? (
        <div className="lo-card space-y-5 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {SLOT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSlot(opt.value)}
                  className={`rounded-lg border px-3 py-1.5 font-mono text-xs ${
                    slot === opt.value
                      ? 'border-[var(--lo-accent-border)] bg-[var(--lo-accent-soft)] text-[var(--lo-accent)]'
                      : 'border-[var(--lo-border)] text-[var(--lo-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => saveSlot(slotItems)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3.5 text-xs font-semibold text-[#100D0B]"
            >
              <Save className="h-3.5 w-3.5" />
              Save Slot
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="lo-input min-w-[220px] flex-1 rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">Select published subject...</option>
              {allSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.title}
                </option>
              ))}
            </select>
            <input
              value={customBadge}
              onChange={(e) => setCustomBadge(e.target.value)}
              placeholder="Custom badge (optional)"
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={addToSlot}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--lo-border-strong)] px-3 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          <div className="divide-y divide-[var(--lo-border)]">
            {slotItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--lo-muted)]">
                No subjects pinned in this slot yet.
              </p>
            ) : (
              slotItems.map((item, idx) => (
                <div key={item.subjectId} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <span className="font-mono text-xs font-semibold text-[var(--lo-accent)]">
                      {item.subjectCode}
                    </span>{' '}
                    <span className="text-sm text-[var(--lo-text)]">{item.subjectTitle}</span>
                    {item.customBadge ? (
                      <span className="ml-2 rounded bg-[var(--lo-accent-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--lo-accent)]">
                        {item.customBadge}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const reordered = [...slotItems]
                        const cur = reordered[idx]
                        const prev = reordered[idx - 1]
                        if (cur && prev) {
                          reordered[idx - 1] = { ...cur, sortOrder: idx - 1 }
                          reordered[idx] = { ...prev, sortOrder: idx }
                          setAllListings((old) => [
                            ...old.filter((r) => r.slot !== slot),
                            ...reordered,
                          ])
                        }
                      }}
                      className="rounded border border-[var(--lo-border)] px-2 py-0.5 disabled:opacity-40"
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAllListings((old) =>
                          old.filter((r) => !(r.slot === slot && r.subjectId === item.subjectId)),
                        )
                      }
                      className="text-[var(--lo-coral)]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <form onSubmit={handleCreateTimetable} className="lo-card grid grid-cols-2 gap-3 rounded-xl p-5 sm:grid-cols-4">
            <select
              value={ttBranch}
              onChange={(e) => setTtBranch(e.target.value)}
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            >
              {RGPV_BRANCHES.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.label}
                </option>
              ))}
            </select>
            <select
              value={ttSem}
              onChange={(e) => setTtSem(Number(e.target.value))}
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  Sem {n}
                </option>
              ))}
            </select>
            <input
              required
              value={ttCode}
              onChange={(e) => setTtCode(e.target.value)}
              placeholder="CS-701"
              className="lo-input rounded-lg px-2.5 py-1.5 font-mono text-xs"
            />
            <input
              required
              value={ttTitle}
              onChange={(e) => setTtTitle(e.target.value)}
              placeholder="Compiler Design"
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              type="datetime-local"
              value={ttDate}
              onChange={(e) => setTtDate(e.target.value)}
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={ttTime}
              onChange={(e) => setTtTime(e.target.value)}
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={ttCycle}
              onChange={(e) => setTtCycle(e.target.value)}
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="inline-flex h-8 items-center justify-center rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
            >
              + Add Exam Date
            </button>
          </form>

          <div className="lo-card divide-y divide-[var(--lo-border)] rounded-xl">
            {entries.length === 0 ? (
              <p className="p-8 text-center text-xs text-[var(--lo-muted)]">
                No timetable entries yet.
              </p>
            ) : (
              entries.map((entry) => (
                <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <span className="font-mono text-xs font-semibold text-[var(--lo-accent)]">
                      {entry.subjectCode}
                    </span>{' '}
                    <span className="text-sm text-[var(--lo-text)]">{entry.subjectTitle}</span>
                    <p className="mt-0.5 font-mono text-[10.5px] text-[var(--lo-muted)]">
                      {entry.branchSlug.toUpperCase()} · Sem {entry.semester} ·{' '}
                      {new Date(entry.examDate).toLocaleDateString()} · {entry.sessionTime} ·{' '}
                      {entry.examCycle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTimetable(entry.id)}
                    className="inline-flex items-center gap-1 text-xs text-[var(--lo-coral)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
