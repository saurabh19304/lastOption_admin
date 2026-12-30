'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, ExternalLink, Loader2, Plus, Search, X } from 'lucide-react'
import { PermissionGate } from '@/components/permission-gate'
import { useToast } from '@/components/toast-provider'
import { ApiClientError, apiFetch, slugifyCode } from '@/lib/api-client'
import {
  RGPV_BRANCHES,
  type AdminSubjectSummary,
  type PublishStatus,
} from '@/lib/api-types'

export default function SubjectsDirectoryPage() {
  return (
    <PermissionGate anyOf={['subjects.read']}>
      <SubjectsDirectoryInner />
    </PermissionGate>
  )
}

function SubjectsDirectoryInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { pushToast } = useToast()
  const mainSiteUrl = process.env.NEXT_PUBLIC_MAIN_SITE_URL || 'http://localhost:3000'

  const [branch, setBranch] = useState(searchParams.get('branch') || '')
  const [sem, setSem] = useState(searchParams.get('sem') || '')
  const [status, setStatus] = useState(searchParams.get('status') || '')
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [debouncedQ, setDebouncedQ] = useState(query)

  const [items, setItems] = useState<AdminSubjectSummary[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)

  // New subject form state
  const [newCode, setNewCode] = useState('')
  const [newSlug, setNewSlug] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newBranch, setNewBranch] = useState('cse')
  const [newSem, setNewSem] = useState(7)
  const [newCredits, setNewCredits] = useState(4)
  const [newGroupTag, setNewGroupTag] = useState<'' | 'A' | 'B'>('')
  const [newElective, setNewElective] = useState(false)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(query.trim()), 200)
    return () => clearTimeout(t)
  }, [query])

  const loadSubjects = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ limit: '100' })
      if (branch) params.set('branch', branch)
      if (sem) params.set('sem', sem)
      if (status) params.set('status', status)
      if (debouncedQ) params.set('q', debouncedQ)
      const data = await apiFetch<{ items: AdminSubjectSummary[]; total: number }>(
        `/admin/subjects?${params.toString()}`,
      )
      setItems(data.items)
      setTotal(data.total)
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to load subjects', 'error')
    } finally {
      setLoading(false)
    }
  }, [branch, sem, status, debouncedQ, pushToast])

  useEffect(() => {
    void loadSubjects()
  }, [loadSubjects])

  async function toggleStatus(subject: AdminSubjectSummary) {
    const next: PublishStatus = subject.status === 'published' ? 'draft' : 'published'
    try {
      await apiFetch(`/admin/subjects/${subject.slug}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      })
      pushToast(`${subject.code} marked as ${next}`, 'success')
      void loadSubjects()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to update status', 'error')
    }
  }

  async function handleCreateSubject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setCreating(true)
    try {
      const slug = slugifyCode(newSlug || newCode)
      await apiFetch('/admin/subjects', {
        method: 'POST',
        body: JSON.stringify({
          slug,
          code: newCode.trim().toUpperCase(),
          title: newTitle.trim(),
          canonicalBranchSlug: newBranch,
          canonicalSemester: newSem,
          credits: newCredits,
          groupTag: newGroupTag || null,
          isElective: newElective,
        }),
      })
      pushToast(`Created ${newCode.toUpperCase()}`, 'success')
      setModalOpen(false)
      router.push(`/subjects/${slug}`)
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Could not create subject', 'error')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
            Catalog Management
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
            Subjects Directory
          </h1>
          <p className="mt-1 text-xs text-[var(--lo-muted)]">
            {total} subjects indexed across PostgreSQL
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3.5 text-xs font-semibold text-[#100D0B] transition-opacity hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          New Subject
        </button>
      </div>

      {/* Filters */}
      <div className="lo-card flex flex-wrap items-center gap-3 rounded-xl p-3.5">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lo-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by code or title..."
            className="lo-input w-full rounded-lg py-1.5 pl-9 pr-3 text-xs"
          />
        </div>
        <select
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
          className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
        >
          <option value="">All Branches</option>
          {RGPV_BRANCHES.map((b) => (
            <option key={b.slug} value={b.slug}>
              {b.label}
            </option>
          ))}
        </select>
        <select
          value={sem}
          onChange={(e) => setSem(e.target.value)}
          className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
        >
          <option value="">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <option key={n} value={String(n)}>
              Sem {n}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
        >
          <option value="">All Status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Table */}
      <div className="lo-card overflow-x-auto rounded-xl">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-[var(--lo-border)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--lo-muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Code & Title</th>
              <th className="px-4 py-3 font-medium">Branch / Sem</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Qs</th>
              <th className="px-4 py-3 font-medium">Diagrams</th>
              <th className="px-4 py-3 font-medium">PYQs</th>
              <th className="px-4 py-3 font-medium">SEO Flags</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--lo-border)]">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-xs text-[var(--lo-muted)]">
                  <Loader2 className="mx-auto mb-2 h-4 w-4 animate-spin" />
                  Loading subjects...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-sm text-[var(--lo-muted)]">
                  No subjects match these filters.
                </td>
              </tr>
            ) : (
              items.map((subject) => {
                const flags: string[] = []
                if (subject.seoFlags.missingEntitySummary) flags.push('No summary')
                if (subject.seoFlags.missingDiagrams) flags.push('0 diagrams')
                if (subject.seoFlags.missingPyqs) flags.push('0 PYQs')

                return (
                  <tr key={subject.id} className="hover:bg-[var(--lo-elevated)]">
                    <td className="px-4 py-3">
                      <Link href={`/subjects/${subject.slug}`} className="block">
                        <span className="font-mono text-xs font-semibold text-[var(--lo-accent)]">
                          {subject.code}
                        </span>
                        <span className="block text-sm font-medium text-[var(--lo-text)]">
                          {subject.title}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[var(--lo-muted)]">
                      {subject.canonicalBranchSlug.toUpperCase()} · Sem {subject.canonicalSemester}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleStatus(subject)}
                        title="Click to toggle Draft / Published"
                        className={`rounded px-2 py-0.5 font-mono text-[10.5px] font-medium uppercase ${
                          subject.status === 'published'
                            ? 'bg-[var(--lo-sage-soft)] text-[var(--lo-sage)]'
                            : subject.status === 'draft'
                              ? 'bg-[var(--lo-accent-soft)] text-[var(--lo-accent)]'
                              : 'bg-[var(--lo-elevated)] text-[var(--lo-muted)]'
                        }`}
                      >
                        {subject.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">
                      {subject.counts.questionCount}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">
                      {subject.counts.diagramCount}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">
                      {subject.counts.pyqCount}
                    </td>
                    <td className="px-4 py-3">
                      {flags.length === 0 ? (
                        <span className="font-mono text-[10.5px] text-[var(--lo-sage)]">Ready</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {flags.map((f) => (
                            <span
                              key={f}
                              className="rounded bg-[var(--lo-coral-soft)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--lo-coral)]"
                            >
                              {f}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-3 font-mono text-xs">
                        <Link
                          href={`/subjects/${subject.slug}`}
                          className="inline-flex items-center gap-1 text-[var(--lo-accent)] hover:opacity-80"
                        >
                          Edit
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                        {subject.status === 'published' ? (
                          <a
                            href={`${mainSiteUrl}/rgpv/${subject.canonicalBranchSlug}/sem-${subject.canonicalSemester}/${subject.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 text-[var(--lo-muted)] hover:text-[var(--lo-text)]"
                          >
                            Live
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create Subject Slide-over Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
          <div className="lo-card flex h-full w-full max-w-md flex-col border-l border-[var(--lo-border-strong)] p-6">
            <div className="flex items-center justify-between border-b border-[var(--lo-border)] pb-4">
              <h2 className="text-base font-semibold text-[var(--lo-text)]">New Subject</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--lo-border)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubject} className="mt-5 flex-1 space-y-4 overflow-y-auto">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
                  Subject Code
                </label>
                <input
                  required
                  value={newCode}
                  onChange={(e) => {
                    setNewCode(e.target.value)
                    setNewSlug(slugifyCode(e.target.value))
                  }}
                  placeholder="CS-603 (C)"
                  className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
                  Canonical Slug
                </label>
                <input
                  required
                  value={newSlug}
                  onChange={(e) => setNewSlug(slugifyCode(e.target.value))}
                  placeholder="cs-603-c"
                  className="lo-input mt-1 w-full rounded-lg px-3 py-2 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
                  Title
                </label>
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Compiler Design"
                  className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
                    Branch
                  </label>
                  <select
                    value={newBranch}
                    onChange={(e) => setNewBranch(e.target.value)}
                    className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                  >
                    {RGPV_BRANCHES.map((b) => (
                      <option key={b.slug} value={b.slug}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
                    Semester
                  </label>
                  <select
                    value={newSem}
                    onChange={(e) => setNewSem(Number(e.target.value))}
                    className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        Sem {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
                    Credits
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={12}
                    value={newCredits}
                    onChange={(e) => setNewCredits(Number(e.target.value))}
                    className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
                    1st-Yr Group
                  </label>
                  <select
                    value={newGroupTag}
                    onChange={(e) => setNewGroupTag(e.target.value as '' | 'A' | 'B')}
                    className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                  >
                    <option value="">None</option>
                    <option value="A">Group A</option>
                    <option value="B">Group B</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[var(--lo-muted)]">
                <input
                  type="checkbox"
                  checked={newElective}
                  onChange={(e) => setNewElective(e.target.checked)}
                />
                Departmental / Open Elective
              </label>

              <button
                type="submit"
                disabled={creating}
                className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-lg bg-[var(--lo-accent)] text-sm font-semibold text-[#100D0B] hover:opacity-90 disabled:opacity-60"
              >
                {creating ? 'Creating...' : 'Create Subject (Draft)'}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}
