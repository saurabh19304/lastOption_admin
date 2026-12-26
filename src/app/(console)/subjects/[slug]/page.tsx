'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ExternalLink,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react'
import { useAdminUser } from '@/components/admin-user-provider'
import { DiagramPreview } from '@/components/diagram-preview'
import { PrecisionTickMeter } from '@/components/precision-tick-meter'
import { useToast } from '@/components/toast-provider'
import { ApiClientError, apiFetch, uploadFileToR2 } from '@/lib/api-client'
import {
  RGPV_BRANCHES,
  type AdminDiagram,
  type AdminPyqPaper,
  type AdminQuestion,
  type AdminRevisionBlock,
  type AdminSubjectDetail,
  type AdminSubjectOffering,
  type AdminUnitWeightage,
  type DiagramRenderMode,
  type MstTag,
  type PublishStatus,
} from '@/lib/api-types'

type StudioTab = 'overview' | 'questions' | 'pyqs' | 'notes'

export default function SubjectStudioPage() {
  const params = useParams<{ slug: string }>()
  const router = useRouter()
  const user = useAdminUser()
  const { pushToast } = useToast()
  const slug = params.slug
  const mainSiteUrl = process.env.NEXT_PUBLIC_MAIN_SITE_URL || 'http://localhost:3000'

  const [detail, setDetail] = useState<AdminSubjectDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<StudioTab>('overview')

  // Tab 1 states
  const [title, setTitle] = useState('')
  const [code, setCode] = useState('')
  const [credits, setCredits] = useState(4)
  const [papersChecked, setPapersChecked] = useState(0)
  const [repeatRatePercent, setRepeatRatePercent] = useState(0)
  const [entitySummary, setEntitySummary] = useState('')
  const [offerings, setOfferings] = useState<AdminSubjectOffering[]>([])
  const [units, setUnits] = useState<AdminUnitWeightage[]>([])

  // Tab 2 states
  const [unitFilter, setUnitFilter] = useState<number | 'all'>('all')
  const [newQText, setNewQText] = useState('')
  const [newQUnit, setNewQUnit] = useState(1)
  const [newQMarks, setNewQMarks] = useState(14)
  const [newQAsked, setNewQAsked] = useState(1)
  const [newQMinutes, setNewQMinutes] = useState(15)
  const [newQSessions, setNewQSessions] = useState('')
  const [newQAnswers, setNewQAnswers] = useState('')
  const [newQHinglish, setNewQHinglish] = useState('')

  // Diagram quick-add state
  const [diagTargetQ, setDiagTargetQ] = useState<string>('')
  const [diagTitle, setDiagTitle] = useState('')
  const [diagCaption, setDiagCaption] = useState('')
  const [diagAlt, setDiagAlt] = useState('')
  const [diagUrl, setDiagUrl] = useState('')
  const [diagSvg, setDiagSvg] = useState('')
  const [diagMode, setDiagMode] = useState<DiagramRenderMode>('themed-svg')
  const [diagStorageKey, setDiagStorageKey] = useState<string | null>(null)

  // Tab 3 states
  const [activePaperId, setActivePaperId] = useState<string>('')
  const [newPaperSlug, setNewPaperSlug] = useState('')
  const [newPaperLabel, setNewPaperLabel] = useState('')
  const [newPaperYear, setNewPaperYear] = useState(2025)
  const [newPaperCode, setNewPaperCode] = useState('')
  const [newItemQNo, setNewItemQNo] = useState('Q1 (a)')
  const [newItemUnit, setNewItemUnit] = useState(1)
  const [newItemMarks, setNewItemMarks] = useState(7)
  const [newItemText, setNewItemText] = useState('')
  const [newItemSteps, setNewItemSteps] = useState('')

  // Tab 4 states
  const [revisions, setRevisions] = useState<AdminRevisionBlock[]>([])

  // Delete modal
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState('')

  const loadDetail = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiFetch<AdminSubjectDetail>(`/admin/subjects/${slug}`)
      setDetail(data)
      setTitle(data.subject.title)
      setCode(data.subject.code)
      setCredits(data.subject.credits)
      setPapersChecked(data.subject.papersChecked)
      setRepeatRatePercent(data.subject.repeatRatePercent)
      setEntitySummary(data.subject.entitySummary)
      setOfferings(data.offerings)
      setUnits(data.unitWeightages)
      setRevisions(data.revisionBlocks)
      if (data.pyqPapers.length > 0 && !activePaperId) {
        setActivePaperId(data.pyqPapers[0]?.id ?? '')
      }
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to load subject', 'error')
    } finally {
      setLoading(false)
    }
  }, [slug, activePaperId, pushToast])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  async function handleStatusChange(next: PublishStatus) {
    try {
      await apiFetch(`/admin/subjects/${slug}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      })
      pushToast(
        next === 'published'
          ? 'Published! ISR revalidation triggered.'
          : `Status changed to ${next}`,
        'success',
      )
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Status update failed', 'error')
    }
  }

  async function handleSaveOverview() {
    try {
      await apiFetch(`/admin/subjects/${slug}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: title.trim(),
          code: code.trim(),
          credits,
          papersChecked,
          repeatRatePercent,
          entitySummary: entitySummary.trim(),
        }),
      })
      pushToast('Subject metadata saved', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Save failed', 'error')
    }
  }

  async function handleSaveOfferings() {
    try {
      await apiFetch(`/admin/subjects/${slug}/offerings`, {
        method: 'PUT',
        body: JSON.stringify({
          offerings: offerings.map((o) => ({
            branchSlug: o.branchSlug,
            semester: o.semester,
            isCanonical: o.isCanonical,
          })),
        }),
      })
      pushToast('Offerings updated', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Offerings update failed', 'error')
    }
  }

  async function handleSaveUnits() {
    try {
      await apiFetch(`/admin/subjects/${slug}/units`, {
        method: 'PUT',
        body: JSON.stringify({ units }),
      })
      pushToast('Unit weightages saved', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Units save failed', 'error')
    }
  }

  async function handleCreateQuestion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    try {
      await apiFetch(`/admin/subjects/${slug}/questions`, {
        method: 'POST',
        body: JSON.stringify({
          unitNumber: newQUnit,
          marks: newQMarks,
          askedCount: newQAsked,
          estMinutes: newQMinutes,
          sessions: newQSessions
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          questionText: newQText.trim(),
          answerPoints: newQAnswers
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          hinglishPoints: newQHinglish
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          isActive: true,
        }),
      })
      setNewQText('')
      setNewQSessions('')
      setNewQAnswers('')
      setNewQHinglish('')
      pushToast('Question added', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Could not add question', 'error')
    }
  }

  async function handleDeleteQuestion(qId: string) {
    try {
      await apiFetch(`/admin/subjects/${slug}/questions/${qId}`, { method: 'DELETE' })
      pushToast('Question deleted', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Delete failed', 'error')
    }
  }

  async function handleUploadDiagramFile(file: File) {
    try {
      const res = await uploadFileToR2(file, 'diagram', slug)
      setDiagUrl(res.publicUrl)
      setDiagStorageKey(res.storageKey)
      pushToast('Uploaded to Cloudflare R2', 'success')
    } catch (err) {
      pushToast(
        err instanceof ApiClientError
          ? err.code === 'R2_NOT_CONFIGURED'
            ? 'R2 not configured — paste an external URL or inline SVG instead.'
            : err.message
          : 'Upload failed',
        'error',
      )
    }
  }

  async function handleAttachDiagram(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!diagTargetQ) {
      pushToast('Select a question first', 'error')
      return
    }
    try {
      await apiFetch(`/admin/subjects/${slug}/diagrams`, {
        method: 'POST',
        body: JSON.stringify({
          questionId: diagTargetQ,
          title: diagTitle.trim(),
          caption: diagCaption.trim(),
          alt: diagAlt.trim(),
          publicUrl: diagUrl.trim() || null,
          storageKey: diagStorageKey,
          svgMarkup: diagSvg.trim() || null,
          renderMode: diagMode,
        }),
      })
      setDiagTitle('')
      setDiagCaption('')
      setDiagAlt('')
      setDiagUrl('')
      setDiagSvg('')
      setDiagStorageKey(null)
      pushToast('Diagram attached', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Attach failed', 'error')
    }
  }

  async function handleDeleteDiagram(dId: string) {
    try {
      await apiFetch(`/admin/subjects/${slug}/diagrams/${dId}`, { method: 'DELETE' })
      pushToast('Diagram removed', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Delete failed', 'error')
    }
  }

  async function handleCreatePaper(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    try {
      const res = await apiFetch<{ paper: AdminPyqPaper }>(`/admin/subjects/${slug}/pyqs`, {
        method: 'POST',
        body: JSON.stringify({
          sessionSlug: newPaperSlug.trim().toLowerCase(),
          sessionLabel: newPaperLabel.trim(),
          year: newPaperYear,
          paperCode: newPaperCode.trim() || code,
          pageImages: [],
          status: 'draft',
        }),
      })
      setNewPaperSlug('')
      setNewPaperLabel('')
      setNewPaperCode('')
      setActivePaperId(res.paper.id)
      pushToast('PYQ paper added', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Create paper failed', 'error')
    }
  }

  async function handleAddSolvedItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!activePaperId) return
    try {
      await apiFetch(`/admin/subjects/${slug}/pyqs/${activePaperId}/items`, {
        method: 'POST',
        body: JSON.stringify({
          qNo: newItemQNo.trim(),
          unitNumber: newItemUnit,
          marks: newItemMarks,
          questionText: newItemText.trim(),
          solutionSteps: newItemSteps
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      })
      setNewItemText('')
      setNewItemSteps('')
      pushToast('Solved item added', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to add solved item', 'error')
    }
  }

  async function handleSaveRevisions() {
    try {
      await apiFetch(`/admin/subjects/${slug}/revision-blocks`, {
        method: 'PUT',
        body: JSON.stringify({
          blocks: revisions.map((r, i) => ({
            unitNumber: r.unitNumber,
            heading: r.heading,
            bullets: r.bullets,
            formulas: r.formulas,
            sortOrder: i,
          })),
        }),
      })
      pushToast('Revision notes saved', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to save notes', 'error')
    }
  }

  async function handleDeleteSubject() {
    try {
      await apiFetch(`/admin/subjects/${slug}`, { method: 'DELETE' })
      pushToast('Subject permanently deleted', 'success')
      router.push('/subjects')
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Delete failed', 'error')
    }
  }

  if (loading || !detail) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-[var(--lo-muted)]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading subject studio...
      </div>
    )
  }

  const activePaper = detail.pyqPapers.find((p) => p.id === activePaperId) ?? detail.pyqPapers[0]
  const totalWeight = units.reduce((acc, u) => acc + u.weightPercent, 0)
  const filteredQuestions: AdminQuestion[] = detail.questions.filter(
    (q) => unitFilter === 'all' || q.unitNumber === unitFilter,
  )

  return (
    <div className="space-y-6">
      {/* Sticky Subject Header */}
      <div className="lo-card sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 rounded-xl px-5 py-4 backdrop-blur-md">
        <div className="min-w-0">
          <Link
            href="/subjects"
            className="inline-flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-wider text-[var(--lo-muted)] hover:text-[var(--lo-accent)]"
          >
            <ArrowLeft className="h-3 w-3" />
            Subjects
          </Link>
          <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
            <span className="font-mono text-sm font-semibold text-[var(--lo-accent)]">
              {detail.subject.code}
            </span>
            <h1 className="truncate text-xl font-bold tracking-tight text-[var(--lo-text)]">
              {detail.subject.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={detail.subject.status}
            onChange={(e) => handleStatusChange(e.target.value as PublishStatus)}
            aria-label="Publish status"
            className="lo-input rounded-lg px-2.5 py-1.5 font-mono text-xs uppercase"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>

          {detail.subject.status === 'published' ? (
            <a
              href={`${mainSiteUrl}/rgpv/${detail.subject.canonicalBranchSlug}/sem-${detail.subject.canonicalSemester}/${detail.subject.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--lo-border-strong)] px-3 text-xs text-[var(--lo-text)] hover:border-[var(--lo-accent-border)]"
            >
              View Live
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}

          {user.role === 'founder' ? (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--lo-coral)]/40 px-2.5 text-xs text-[var(--lo-coral)] hover:bg-[var(--lo-coral-soft)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          ) : null}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[var(--lo-border)]">
        {(
          [
            ['overview', 'Overview & Units'],
            ['questions', `Questions & Diagrams (${detail.questions.length})`],
            ['pyqs', `PYQ Papers (${detail.pyqPapers.length})`],
            ['notes', `Revision Notes (${detail.revisionBlocks.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
              tab === id
                ? 'border-[var(--lo-accent)] text-[var(--lo-accent)]'
                : 'border-transparent text-[var(--lo-muted)] hover:text-[var(--lo-text)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview, Offerings & Units */}
      {tab === 'overview' ? (
        <div className="space-y-6">
          <section className="lo-card space-y-4 rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--lo-text)]">Metadata & GEO Summary</h2>
              <button
                type="button"
                onClick={handleSaveOverview}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
              >
                <Save className="h-3.5 w-3.5" />
                Save Metadata
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Code"
                className="lo-input rounded-lg px-3 py-2 text-xs font-mono"
              />
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title"
                className="lo-input rounded-lg px-3 py-2 text-xs sm:col-span-2"
              />
              <div>
                <label className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">Credits</label>
                <input
                  type="number"
                  value={credits}
                  onChange={(e) => setCredits(Number(e.target.value))}
                  className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Papers Checked
                </label>
                <input
                  type="number"
                  value={papersChecked}
                  onChange={(e) => setPapersChecked(Number(e.target.value))}
                  className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Repeat Rate %
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={repeatRatePercent}
                  onChange={(e) => setRepeatRatePercent(Number(e.target.value))}
                  className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Entity Summary (GEO / SERP)
                </label>
                <span className="font-mono text-[10px] text-[var(--lo-muted)]">
                  {entitySummary.length} chars
                </span>
              </div>
              <textarea
                rows={3}
                value={entitySummary}
                onChange={(e) => setEntitySummary(e.target.value)}
                className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-xs leading-relaxed"
              />
            </div>
          </section>

          {/* Offerings */}
          <section className="lo-card space-y-3 rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--lo-text)]">Subject Offerings</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setOfferings((prev) => [
                      ...prev,
                      { branchSlug: 'it', semester: detail.subject.canonicalSemester, isCanonical: false },
                    ])
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--lo-border-strong)] px-2.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
                <button
                  type="button"
                  onClick={handleSaveOfferings}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
                >
                  Save Offerings
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {offerings.map((o, idx) => (
                <div key={`${o.branchSlug}-${o.semester}-${idx}`} className="flex items-center gap-2">
                  <select
                    value={o.branchSlug}
                    onChange={(e) =>
                      setOfferings((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, branchSlug: e.target.value } : row)),
                      )
                    }
                    className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
                  >
                    {RGPV_BRANCHES.map((b) => (
                      <option key={b.slug} value={b.slug}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={o.semester}
                    onChange={(e) =>
                      setOfferings((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, semester: Number(e.target.value) } : row,
                        ),
                      )
                    }
                    className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        Sem {n}
                      </option>
                    ))}
                  </select>
                  {o.isCanonical ? (
                    <span className="font-mono text-[10px] uppercase text-[var(--lo-accent)]">
                      Canonical
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setOfferings((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-xs text-[var(--lo-coral)]"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Units 1-5 Weightage Ledger */}
          <section className="lo-card space-y-4 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[var(--lo-text)]">
                  Unit Weightage & Syllabus (Units 1–5)
                </h2>
                <p className="font-mono text-[10.5px] text-[var(--lo-muted)]">
                  Weight sum: {totalWeight}% {totalWeight === 100 ? '· OK' : '· target 100%'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveUnits}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
              >
                <Save className="h-3.5 w-3.5" />
                Save Units
              </button>
            </div>

            {/* Proportional multi-segment strip */}
            <div className="flex h-2 gap-[3px]" aria-label="Unit weightage proportion">
              {units.map((u, idx) => (
                <div
                  key={u.unitNumber}
                  title={`U${u.unitNumber}: ${u.weightPercent}%`}
                  className="rounded-[2px]"
                  style={{
                    width: `${Math.max(4, u.weightPercent)}%`,
                    backgroundColor: 'var(--lo-accent)',
                    opacity: [1, 0.85, 0.68, 0.52, 0.38][idx] ?? 0.5,
                  }}
                />
              ))}
            </div>

            <div className="divide-y divide-[var(--lo-border)]">
              {units.map((u, idx) => (
                <div key={u.unitNumber} className="grid grid-cols-1 gap-3 py-3 md:grid-cols-12">
                  <div className="flex items-center gap-2 md:col-span-4">
                    <span className="font-mono text-xs font-semibold text-[var(--lo-accent)]">
                      U{u.unitNumber}
                    </span>
                    <input
                      value={u.title}
                      onChange={(e) =>
                        setUnits((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, title: e.target.value } : row)),
                        )
                      }
                      className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-2 md:col-span-5">
                    <input
                      type="number"
                      value={u.marksAsked}
                      onChange={(e) =>
                        setUnits((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, marksAsked: Number(e.target.value) } : row,
                          ),
                        )
                      }
                      title="Marks asked"
                      className="lo-input rounded-lg px-2 py-1.5 font-mono text-xs"
                    />
                    <input
                      type="number"
                      value={u.weightPercent}
                      onChange={(e) =>
                        setUnits((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, weightPercent: Number(e.target.value) } : row,
                          ),
                        )
                      }
                      title="Weight %"
                      className="lo-input rounded-lg px-2 py-1.5 font-mono text-xs"
                    />
                    <input
                      type="number"
                      value={u.repeatPercent}
                      onChange={(e) =>
                        setUnits((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, repeatPercent: Number(e.target.value) } : row,
                          ),
                        )
                      }
                      title="Repeat %"
                      className="lo-input rounded-lg px-2 py-1.5 font-mono text-xs"
                    />
                    <select
                      value={u.mstTag}
                      onChange={(e) =>
                        setUnits((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, mstTag: e.target.value as MstTag } : row,
                          ),
                        )
                      }
                      className="lo-input rounded-lg px-1.5 py-1.5 text-xs"
                    >
                      <option value="MST-1">MST-1</option>
                      <option value="MST-2">MST-2</option>
                      <option value="End-Sem">End-Sem</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-end md:col-span-3">
                    <PrecisionTickMeter value={u.repeatPercent} label="repeat" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {/* Tab 2: Questions & Diagrams */}
      {tab === 'questions' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 1, 2, 3, 4, 5] as const).map((u) => (
              <button
                key={String(u)}
                type="button"
                onClick={() => setUnitFilter(u)}
                className={`rounded-lg border px-3 py-1 font-mono text-xs ${
                  unitFilter === u
                    ? 'border-[var(--lo-accent-border)] bg-[var(--lo-accent-soft)] text-[var(--lo-accent)]'
                    : 'border-[var(--lo-border)] text-[var(--lo-muted)]'
                }`}
              >
                {u === 'all' ? 'All Units' : `U${u}`}
              </button>
            ))}
          </div>

          {/* Add Question Form */}
          <form onSubmit={handleCreateQuestion} className="lo-card space-y-3 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-[var(--lo-text)]">Add Important Question</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <select
                value={newQUnit}
                onChange={(e) => setNewQUnit(Number(e.target.value))}
                className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
              >
                {[1, 2, 3, 4, 5].map((u) => (
                  <option key={u} value={u}>
                    Unit {u}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={newQMarks}
                onChange={(e) => setNewQMarks(Number(e.target.value))}
                placeholder="Marks"
                className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                value={newQAsked}
                onChange={(e) => setNewQAsked(Number(e.target.value))}
                placeholder="Asked ×"
                className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                value={newQMinutes}
                onChange={(e) => setNewQMinutes(Number(e.target.value))}
                placeholder="Min"
                className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                value={newQSessions}
                onChange={(e) => setNewQSessions(e.target.value)}
                placeholder="Dec 2024, Jun 2024"
                className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>
            <textarea
              required
              rows={2}
              value={newQText}
              onChange={(e) => setNewQText(e.target.value)}
              placeholder="Canonical question prompt..."
              className="lo-input w-full rounded-lg px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <textarea
                rows={3}
                value={newQAnswers}
                onChange={(e) => setNewQAnswers(e.target.value)}
                placeholder="Answer points (one per line)..."
                className="lo-input w-full rounded-lg px-3 py-2 text-xs"
              />
              <textarea
                rows={3}
                value={newQHinglish}
                onChange={(e) => setNewQHinglish(e.target.value)}
                placeholder="Hinglish summary points (optional, one per line)..."
                className="lo-input w-full rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3.5 text-xs font-semibold text-[#100D0B]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Question
            </button>
          </form>

          {/* Existing Questions List */}
          <div className="space-y-3">
            {filteredQuestions.map((q) => {
              const attached: AdminDiagram[] = detail.diagrams.filter((d) => d.questionId === q.id)
              return (
                <article key={q.id} className="lo-card space-y-3 rounded-xl p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                      <span className="text-[var(--lo-accent)]">U{q.unitNumber}</span>
                      <span className="text-[var(--lo-coral)]">Asked {q.askedCount}×</span>
                      <span className="text-[var(--lo-muted)]">
                        {q.marks}m · {q.estMinutes} min
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="text-xs text-[var(--lo-coral)] hover:opacity-80"
                    >
                      Delete
                    </button>
                  </div>
                  <p className="font-reading text-base leading-relaxed text-[var(--lo-text)]">
                    {q.questionText}
                  </p>
                  {attached.length > 0 ? (
                    <div className="space-y-3 border-t border-[var(--lo-border)] pt-3">
                      {attached.map((d) => (
                        <div key={d.id} className="space-y-2">
                          <DiagramPreview
                            title={d.title}
                            alt={d.alt}
                            caption={d.caption}
                            src={d.publicUrl}
                            svgMarkup={d.svgMarkup}
                            renderMode={d.renderMode}
                          />
                          <button
                            type="button"
                            onClick={() => handleDeleteDiagram(d.id)}
                            className="font-mono text-[10.5px] text-[var(--lo-coral)]"
                          >
                            Remove diagram
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </article>
              )
            })}
          </div>

          {/* Attach Diagram Form */}
          <form onSubmit={handleAttachDiagram} className="lo-card space-y-3 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-[var(--lo-text)]">
              Attach Diagram (R2 Upload or Inline SVG)
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={diagTargetQ}
                onChange={(e) => setDiagTargetQ(e.target.value)}
                className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
              >
                <option value="">Select question...</option>
                {detail.questions.map((q) => (
                  <option key={q.id} value={q.id}>
                    U{q.unitNumber}: {q.questionText.slice(0, 48)}...
                  </option>
                ))}
              </select>
              <input
                required
                value={diagTitle}
                onChange={(e) => setDiagTitle(e.target.value)}
                placeholder="Diagram title"
                className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
              />
              <select
                value={diagMode}
                onChange={(e) => setDiagMode(e.target.value as DiagramRenderMode)}
                className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
              >
                <option value="themed-svg">themed-svg</option>
                <option value="line-art">line-art</option>
                <option value="framed-paper">framed-paper</option>
              </select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                value={diagAlt}
                onChange={(e) => setDiagAlt(e.target.value)}
                placeholder="Accessible alt text"
                className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
              />
              <input
                required
                value={diagCaption}
                onChange={(e) => setDiagCaption(e.target.value)}
                placeholder="Caption"
                className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={diagUrl}
                onChange={(e) => setDiagUrl(e.target.value)}
                placeholder="Image URL (or upload below)"
                className="lo-input flex-1 rounded-lg px-2.5 py-1.5 text-xs"
              />
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--lo-border-strong)] px-3 text-xs hover:border-[var(--lo-accent-border)]">
                <Upload className="h-3.5 w-3.5" />
                Upload PNG/WEBP
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void handleUploadDiagramFile(file)
                  }}
                />
              </label>
            </div>
            <textarea
              rows={3}
              value={diagSvg}
              onChange={(e) => setDiagSvg(e.target.value)}
              placeholder="Or paste inline <svg>...</svg> markup"
              className="lo-input w-full rounded-lg px-3 py-2 font-mono text-xs"
            />
            {diagTitle ? (
              <DiagramPreview
                title={diagTitle}
                alt={diagAlt || diagTitle}
                caption={diagCaption}
                src={diagUrl || null}
                svgMarkup={diagSvg || null}
                renderMode={diagMode}
              />
            ) : null}
            <button
              type="submit"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3.5 text-xs font-semibold text-[#100D0B]"
            >
              Attach Diagram
            </button>
          </form>
        </div>
      ) : null}

      {/* Tab 3: PYQ Papers */}
      {tab === 'pyqs' ? (
        <div className="space-y-6">
          <form onSubmit={handleCreatePaper} className="lo-card grid grid-cols-2 gap-3 rounded-xl p-5 sm:grid-cols-5">
            <input
              required
              value={newPaperSlug}
              onChange={(e) => setNewPaperSlug(e.target.value)}
              placeholder="dec-2025"
              className="lo-input rounded-lg px-2.5 py-1.5 font-mono text-xs"
            />
            <input
              required
              value={newPaperLabel}
              onChange={(e) => setNewPaperLabel(e.target.value)}
              placeholder="Dec 2025"
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              value={newPaperYear}
              onChange={(e) => setNewPaperYear(Number(e.target.value))}
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={newPaperCode}
              onChange={(e) => setNewPaperCode(e.target.value)}
              placeholder={`${code} (GS)`}
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="inline-flex h-8 items-center justify-center rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
            >
              + Add Paper
            </button>
          </form>

          {detail.pyqPapers.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {detail.pyqPapers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePaperId(p.id)}
                  className={`rounded-lg border px-3 py-1.5 font-mono text-xs ${
                    activePaper?.id === p.id
                      ? 'border-[var(--lo-accent-border)] bg-[var(--lo-accent-soft)] text-[var(--lo-accent)]'
                      : 'border-[var(--lo-border)] text-[var(--lo-muted)]'
                  }`}
                >
                  {p.sessionLabel} · {p.status}
                </button>
              ))}
            </div>
          ) : null}

          {activePaper ? (
            <div className="lo-card space-y-4 rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--lo-text)]">
                  {activePaper.sessionLabel} — {activePaper.paperCode}
                </h2>
                <span className="font-mono text-xs uppercase text-[var(--lo-muted)]">
                  {activePaper.solvedItems.length} solved items
                </span>
              </div>

              <form onSubmit={handleAddSolvedItem} className="space-y-2 border-t border-[var(--lo-border)] pt-4">
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    value={newItemQNo}
                    onChange={(e) => setNewItemQNo(e.target.value)}
                    placeholder="Q1 (a)"
                    className="lo-input rounded-lg px-2.5 py-1.5 font-mono text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={newItemUnit}
                    onChange={(e) => setNewItemUnit(Number(e.target.value))}
                    className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    value={newItemMarks}
                    onChange={(e) => setNewItemMarks(Number(e.target.value))}
                    className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  value={newItemText}
                  onChange={(e) => setNewItemText(e.target.value)}
                  placeholder="Question text..."
                  className="lo-input w-full rounded-lg px-3 py-2 text-xs"
                />
                <textarea
                  rows={3}
                  value={newItemSteps}
                  onChange={(e) => setNewItemSteps(e.target.value)}
                  placeholder="Solution steps (one per line)..."
                  className="lo-input w-full rounded-lg px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex h-8 items-center rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
                >
                  Add Solved Item
                </button>
              </form>

              <div className="divide-y divide-[var(--lo-border)]">
                {activePaper.solvedItems.map((item) => (
                  <div key={item.id} className="py-3">
                    <p className="font-mono text-[10.5px] text-[var(--lo-accent)]">
                      {item.qNo} · U{item.unitNumber} · {item.marks}m
                    </p>
                    <p className="mt-1 text-sm font-medium text-[var(--lo-text)]">
                      {item.questionText}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Tab 4: Revision Notes */}
      {tab === 'notes' ? (
        <div className="lo-card space-y-4 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--lo-text)]">1-Page Revision Blocks</h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setRevisions((prev) => [
                    ...prev,
                    {
                      unitNumber: 1,
                      heading: 'New Revision Sheet',
                      bullets: ['Key takeaway'],
                      formulas: [],
                      sortOrder: prev.length,
                    },
                  ])
                }
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--lo-border-strong)] px-2.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Block
              </button>
              <button
                type="button"
                onClick={handleSaveRevisions}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
              >
                <Save className="h-3.5 w-3.5" />
                Save Notes
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {revisions.map((block, idx) => (
              <div
                key={`${block.heading}-${idx}`}
                className="space-y-2 rounded-lg border border-[var(--lo-border)] p-4"
              >
                <div className="flex items-center gap-2">
                  <select
                    value={block.unitNumber}
                    onChange={(e) =>
                      setRevisions((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, unitNumber: Number(e.target.value) } : r,
                        ),
                      )
                    }
                    className="lo-input rounded-lg px-2 py-1 text-xs"
                  >
                    {[1, 2, 3, 4, 5].map((u) => (
                      <option key={u} value={u}>
                        U{u}
                      </option>
                    ))}
                  </select>
                  <input
                    value={block.heading}
                    onChange={(e) =>
                      setRevisions((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, heading: e.target.value } : r)),
                      )
                    }
                    className="lo-input flex-1 rounded-lg px-2.5 py-1 text-xs font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setRevisions((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-xs text-[var(--lo-coral)]"
                  >
                    Remove
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={block.bullets.join('\n')}
                  onChange={(e) =>
                    setRevisions((prev) =>
                      prev.map((r, i) =>
                        i === idx ? { ...r, bullets: e.target.value.split('\n') } : r,
                      ),
                    )
                  }
                  placeholder="Bullets (one per line)"
                  className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                />
                <input
                  value={block.formulas.join(' | ')}
                  onChange={(e) =>
                    setRevisions((prev) =>
                      prev.map((r, i) =>
                        i === idx
                          ? {
                              ...r,
                              formulas: e.target.value
                                .split('|')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }
                          : r,
                      ),
                    )
                  }
                  placeholder="Formulas (separated by |)"
                  className="lo-input w-full rounded-lg px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Typed-slug Delete Confirmation Modal (Founder Only) */}
      {deleteOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="lo-card w-full max-w-md space-y-4 rounded-2xl p-6">
            <h2 className="text-base font-semibold text-[var(--lo-coral)]">
              Permanently Delete {detail.subject.code}
            </h2>
            <p className="text-xs leading-relaxed text-[var(--lo-muted)]">
              Type <code className="font-mono text-[var(--lo-text)]">{detail.subject.slug}</code> to
              confirm permanent deletion of this subject and all its questions, diagrams, and PYQs.
            </p>
            <input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder={detail.subject.slug}
              className="lo-input w-full rounded-lg px-3 py-2 font-mono text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="rounded-lg border border-[var(--lo-border)] px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirm !== detail.subject.slug}
                onClick={handleDeleteSubject}
                className="rounded-lg bg-[var(--lo-coral)] px-3 py-1.5 text-xs font-semibold text-[#100D0B] disabled:opacity-40"
              >
                Delete Forever
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
