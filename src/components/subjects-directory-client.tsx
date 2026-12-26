'use client'

import { useMemo, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Plus, Search, X } from 'lucide-react'
import {
  BRANCHES,
  SEMESTER_IDS,
  SEMESTER_LABELS,
  slugifySubjectCode,
  type BranchId,
  type SemesterId,
  type SubjectRecord,
} from '@/lib/schema'
import { useToast } from '@/components/toast-provider'

export function SubjectsDirectoryClient({
  initialSubjects,
  initialBranch = 'all',
}: {
  initialSubjects: SubjectRecord[]
  initialBranch?: string
}) {
  const router = useRouter()
  const { notify } = useToast()
  const [subjects, setSubjects] = useState(initialSubjects)
  const [branchFilter, setBranchFilter] = useState(initialBranch)
  const [semFilter, setSemFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [showNew, setShowNew] = useState(false)

  // New subject modal state
  const [code, setCode] = useState('')
  const [title, setTitle] = useState('')
  const [branch, setBranch] = useState<BranchId>('cse')
  const [sem, setSem] = useState<SemesterId>('sem-6')
  const [credits, setCredits] = useState(4)
  const [theoryMarks, setTheoryMarks] = useState(70)
  const [midSemMarks, setMidSemMarks] = useState(20)
  const [creating, setCreating] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return subjects.filter((s) => {
      if (branchFilter !== 'all' && s.branch !== branchFilter) return false
      if (semFilter !== 'all' && s.sem !== semFilter) return false
      if (
        q &&
        !s.code.toLowerCase().includes(q) &&
        !s.title.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [branchFilter, query, semFilter, subjects])

  const countDiagrams = (s: SubjectRecord) =>
    s.questions.reduce((sum, q) => sum + q.diagrams.length, 0) +
    s.pyqPapers.reduce(
      (sum, p) =>
        sum +
        p.solvedQuestions.reduce((acc, sq) => acc + sq.diagrams.length, 0),
      0,
    )

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!code.trim() || !title.trim()) return
    setCreating(true)
    const slug = slugifySubjectCode(code)
    const payload: SubjectRecord = {
      slug,
      code: code.trim().toUpperCase(),
      title: title.trim(),
      branch,
      sem,
      credits,
      schemeTheoryMarks: theoryMarks,
      schemeMidSemMarks: midSemMarks,
      papersChecked: 0,
      repeatRatePercent: 0,
      lastVerified: new Date().toISOString().slice(0, 10),
      entitySummary: `${code.trim().toUpperCase()} ${title.trim()} is an RGPV B.Tech ${branch.toUpperCase()} ${SEMESTER_LABELS[sem]} subject.`,
      unitWeightage: ([1, 2, 3, 4, 5] as const).map((unit) => ({
        unit,
        title: `Unit ${unit}`,
        marksAsked: 20,
        weightPercent: 20,
        mstTag: unit <= 2 ? 'MST-1' : unit <= 4 ? 'MST-2' : 'End-Sem',
      })),
      questions: [],
      pyqPapers: [],
      syllabus: ([1, 2, 3, 4, 5] as const).map((unit) => ({
        unit,
        title: `Unit ${unit}`,
        topics: [],
        highRepeatTopics: [],
      })),
      revisionNotes: [],
    }

    try {
      const res = await fetch('/api/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as { subject?: SubjectRecord; error?: string }
      if (!res.ok || !data.subject) {
        notify(data.error ?? 'Failed to create subject.', 'error')
        return
      }
      setSubjects((prev) => [...prev, data.subject!])
      notify(`Created ${data.subject.code}`)
      setShowNew(false)
      router.push(`/subjects/${data.subject.slug}`)
    } catch {
      notify('Network error creating subject.', 'error')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
            RGPV Catalog
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
            Subjects &amp; Catalog
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowNew(true)}
          className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold"
          style={{ backgroundColor: 'var(--lo-accent)', color: '#100D0B' }}
        >
          <Plus className="h-4 w-4" />
          New Subject
        </button>
      </div>

      {/* Filters */}
      <div className="lo-card flex flex-wrap items-center gap-2 rounded-xl p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lo-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by code or title..."
            className="lo-input h-9 w-full rounded-lg pl-9 pr-3 text-xs"
          />
        </div>
        <select
          aria-label="Filter by branch"
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="lo-input h-9 rounded-lg px-2.5 font-mono text-xs"
        >
          <option value="all">All Branches</option>
          {BRANCHES.map((b) => (
            <option key={b.id} value={b.id}>
              {b.shortLabel}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by semester"
          value={semFilter}
          onChange={(e) => setSemFilter(e.target.value)}
          className="lo-input h-9 rounded-lg px-2.5 font-mono text-xs"
        >
          <option value="all">All Semesters</option>
          {SEMESTER_IDS.map((id) => (
            <option key={id} value={id}>
              {SEMESTER_LABELS[id]}
            </option>
          ))}
        </select>
      </div>

      {/* Dense Table */}
      <div className="lo-card overflow-x-auto rounded-xl">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-[var(--lo-border)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--lo-muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Code &amp; Title</th>
              <th className="px-4 py-3 font-medium">Branch / Sem</th>
              <th className="px-4 py-3 font-medium">Credits</th>
              <th className="px-4 py-3 font-medium">Qs</th>
              <th className="px-4 py-3 font-medium">Diagrams</th>
              <th className="px-4 py-3 font-medium">PYQs</th>
              <th className="px-4 py-3 font-medium">Repeat %</th>
              <th className="px-4 py-3 font-medium">Verified</th>
              <th className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--lo-border)]">
            {filtered.map((s) => (
              <tr
                key={s.slug}
                className="transition-colors hover:bg-[var(--lo-elevated)]"
              >
                <td className="px-4 py-3">
                  <span className="mr-2 font-mono font-semibold text-[var(--lo-accent)]">
                    {s.code}
                  </span>
                  <span className="font-medium text-[var(--lo-text)]">
                    {s.title}
                  </span>
                </td>
                <td className="px-4 py-3 font-mono text-[var(--lo-muted)]">
                  {s.branch.toUpperCase()} / {s.sem}
                </td>
                <td className="px-4 py-3 font-mono tabular-nums text-[var(--lo-text)]">
                  {s.credits}
                </td>
                <td className="px-4 py-3 font-mono tabular-nums text-[var(--lo-text)]">
                  {s.questions.length}
                </td>
                <td className="px-4 py-3 font-mono tabular-nums text-[var(--lo-text)]">
                  {countDiagrams(s)}
                </td>
                <td className="px-4 py-3 font-mono tabular-nums text-[var(--lo-text)]">
                  {s.pyqPapers.length}
                </td>
                <td className="px-4 py-3 font-mono tabular-nums text-[var(--lo-sage)]">
                  {s.repeatRatePercent}%
                </td>
                <td className="px-4 py-3 font-mono text-[var(--lo-muted)]">
                  {s.lastVerified}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/subjects/${s.slug}`}
                    className="inline-flex items-center gap-1 font-mono font-semibold text-[var(--lo-accent)] hover:opacity-80"
                  >
                    Edit
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-4 py-10 text-center text-[var(--lo-muted)]"
                >
                  No subjects match the current filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {/* + New Subject Modal */}
      {showNew ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowNew(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="lo-card w-full max-w-md space-y-4 rounded-2xl p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--lo-text)]">
                New RGPV Subject
              </h2>
              <button
                type="button"
                onClick={() => setShowNew(false)}
                aria-label="Close modal"
                className="text-[var(--lo-muted)] hover:text-[var(--lo-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Code
                </label>
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="CS-603 (C)"
                  className="lo-input h-9 w-full rounded-lg px-3 font-mono text-xs"
                />
                {code ? (
                  <p className="mt-1 font-mono text-[10px] text-[var(--lo-muted)]">
                    slug: {slugifySubjectCode(code)}
                  </p>
                ) : null}
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Credits
                </label>
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={credits}
                  onChange={(e) => setCredits(Number(e.target.value))}
                  className="lo-input h-9 w-full rounded-lg px-3 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                Subject Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Compiler Design"
                className="lo-input h-9 w-full rounded-lg px-3 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Branch
                </label>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value as BranchId)}
                  className="lo-input h-9 w-full rounded-lg px-2.5 font-mono text-xs"
                >
                  {BRANCHES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Semester
                </label>
                <select
                  value={sem}
                  onChange={(e) => setSem(e.target.value as SemesterId)}
                  className="lo-input h-9 w-full rounded-lg px-2.5 font-mono text-xs"
                >
                  {SEMESTER_IDS.map((id) => (
                    <option key={id} value={id}>
                      {SEMESTER_LABELS[id]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Theory Marks
                </label>
                <input
                  type="number"
                  value={theoryMarks}
                  onChange={(e) => setTheoryMarks(Number(e.target.value))}
                  className="lo-input h-9 w-full rounded-lg px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Mid-Sem Marks
                </label>
                <input
                  type="number"
                  value={midSemMarks}
                  onChange={(e) => setMidSemMarks(Number(e.target.value))}
                  className="lo-input h-9 w-full rounded-lg px-3 font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNew(false)}
                className="rounded-lg border border-[var(--lo-border-strong)] px-3.5 py-2 text-xs text-[var(--lo-muted)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-60"
                style={{ backgroundColor: 'var(--lo-accent)', color: '#100D0B' }}
              >
                {creating ? 'Creating...' : 'Create Subject'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  )
}
