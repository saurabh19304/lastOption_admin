'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { useAdminUser } from '@/components/admin-user-provider'
import { DiagramPreview } from '@/components/diagram-preview'
import { PermissionGate } from '@/components/permission-gate'
import { PrecisionTickMeter } from '@/components/precision-tick-meter'
import { useToast } from '@/components/toast-provider'
import { UploadDropzone } from '@/components/upload-dropzone'
import { ApiClientError, apiFetch, uploadFileToR2 } from '@/lib/api-client'
import {
  RGPV_BRANCHES,
  type AdminDiagram,
  type AdminPyqPageImage,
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
import { hasPermission } from '@/lib/permissions'

type StudioTab = 'overview' | 'questions' | 'pyqs' | 'notes'

function cleanLines(lines: string[]): string[] {
  return lines.map((line) => line.trim()).filter(Boolean)
}

export default function SubjectStudioPage() {
  return (
    <PermissionGate anyOf={['subjects.read']}>
      <SubjectStudioInner />
    </PermissionGate>
  )
}

function SubjectStudioInner() {
  const params = useParams<{ slug: string }>()
  const router = useRouter()
  const user = useAdminUser()
  const canDelete = hasPermission(user, 'subjects.delete')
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

  // Tab 2 inline question edit states
  const [editingQId, setEditingQId] = useState<string | null>(null)
  const [editQUnit, setEditQUnit] = useState(1)
  const [editQMarks, setEditQMarks] = useState(14)
  const [editQMinutes, setEditQMinutes] = useState(15)
  const [editQSessions, setEditQSessions] = useState('')
  const [editQText, setEditQText] = useState('')
  const [editQAnswers, setEditQAnswers] = useState('')
  const [editQHinglish, setEditQHinglish] = useState('')

  // Diagram quick-add state
  const [diagTargetQ, setDiagTargetQ] = useState<string>('')
  const [diagTargetItemId, setDiagTargetItemId] = useState<string>('')
  const [diagTitle, setDiagTitle] = useState('')
  const [diagCaption, setDiagCaption] = useState('')
  const [diagAlt, setDiagAlt] = useState('')
  const [diagUrl, setDiagUrl] = useState('')
  const [diagSvg, setDiagSvg] = useState('')
  const [diagMode, setDiagMode] = useState<DiagramRenderMode>('themed-svg')
  const [diagStorageKey, setDiagStorageKey] = useState<string | null>(null)

  // Tab 3 inline solved item edit states
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const [editItemQNo, setEditItemQNo] = useState('')
  const [editItemUnit, setEditItemUnit] = useState(1)
  const [editItemMarks, setEditItemMarks] = useState(7)
  const [editItemText, setEditItemText] = useState('')
  const [editItemSteps, setEditItemSteps] = useState('')
  const [editItemTip, setEditItemTip] = useState('')

  // Tab 3 states
  const [activePaperId, setActivePaperId] = useState<string>('')
  const [newPaperSlug, setNewPaperSlug] = useState('')
  const [newPaperLabel, setNewPaperLabel] = useState('')
  const [newPaperYear, setNewPaperYear] = useState(2025)
  const [newPaperCode, setNewPaperCode] = useState('')
  const [paperStatus, setPaperStatus] = useState<PublishStatus>('draft')
  const [paperPdfUrl, setPaperPdfUrl] = useState('')
  const [paperPdfStorageKey, setPaperPdfStorageKey] = useState<string | null>(null)
  const [paperPageImages, setPaperPageImages] = useState<AdminPyqPageImage[]>([])
  const [paperSaving, setPaperSaving] = useState(false)
  const [paperUploading, setPaperUploading] = useState(false)
  const [newItemQNo, setNewItemQNo] = useState('Q1 (a)')
  const [newItemUnit, setNewItemUnit] = useState(1)
  const [newItemMarks, setNewItemMarks] = useState(7)
  const [newItemText, setNewItemText] = useState('')
  const [newItemSteps, setNewItemSteps] = useState('')

  // Tab 4 states
  const [revisions, setRevisions] = useState<AdminRevisionBlock[]>([])
  const [notesSaving, setNotesSaving] = useState(false)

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

  const activePaper = detail?.pyqPapers.find((p) => p.id === activePaperId) ?? detail?.pyqPapers[0]

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  useEffect(() => {
    if (!activePaper) return
    setPaperStatus(activePaper.status)
    setPaperPdfUrl(activePaper.pdfPublicUrl ?? '')
    setPaperPdfStorageKey(activePaper.pdfStorageKey ?? null)
    setPaperPageImages(activePaper.pageImages ?? [])
  }, [activePaper])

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
    const cleanUnits = units.map((u) => ({
      unitNumber: u.unitNumber,
      title: u.title.trim() || `Unit ${u.unitNumber}`,
      marksAsked: u.marksAsked,
      weightPercent: u.weightPercent,
      repeatPercent: u.repeatPercent,
      estStudyMinutes: Number.isFinite(u.estStudyMinutes)
        ? Math.min(600, Math.max(5, u.estStudyMinutes))
        : 45,
      mstTag: u.mstTag,
      syllabusTopics: cleanLines(u.syllabusTopics),
      highRepeatTopics: cleanLines(u.highRepeatTopics),
    }))
    try {
      await apiFetch(`/admin/subjects/${slug}/units`, {
        method: 'PUT',
        body: JSON.stringify({ units: cleanUnits }),
      })
      pushToast('Units, syllabus & weightages saved', 'success')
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

  function startEditQuestion(q: AdminQuestion) {
    setEditingQId(q.id)
    setEditQUnit(q.unitNumber)
    setEditQMarks(q.marks)
    setEditQMinutes(q.estMinutes)
    setEditQSessions(q.sessions.join(', '))
    setEditQText(q.questionText)
    setEditQAnswers(q.answerPoints.join('\n'))
    setEditQHinglish(q.hinglishPoints.join('\n'))
  }

  async function handleSaveQuestionEdit(qId: string) {
    try {
      const sessions = editQSessions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      await apiFetch(`/admin/subjects/${slug}/questions/${qId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          unitNumber: editQUnit,
          marks: editQMarks,
          estMinutes: editQMinutes,
          sessions,
          questionText: editQText.trim(),
          answerPoints: editQAnswers
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          hinglishPoints: editQHinglish
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      })
      setEditingQId(null)
      pushToast('Question & answer updated', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Update failed', 'error')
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
      pushToast('Diagram image uploaded', 'success')
    } catch (err) {
      pushToast(
        err instanceof ApiClientError
          ? err.code === 'R2_NOT_CONFIGURED'
            ? 'Storage not configured — paste an external URL or inline SVG instead.'
            : err.message
          : 'Upload failed',
        'error',
      )
    }
  }

  async function handleAttachDiagram(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!diagTargetQ && !diagTargetItemId) {
      pushToast('Select a question or PYQ solved item first', 'error')
      return
    }
    try {
      await apiFetch(`/admin/subjects/${slug}/diagrams`, {
        method: 'POST',
        body: JSON.stringify({
          questionId: diagTargetQ || null,
          pyqSolvedItemId: diagTargetItemId || null,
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
      setDiagTargetQ('')
      setDiagTargetItemId('')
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

  async function handleSavePaper(overrides?: {
    status?: PublishStatus
    pdfPublicUrl?: string | null
    pdfStorageKey?: string | null
    pageImages?: AdminPyqPageImage[]
  }) {
    if (!activePaper) return
    setPaperSaving(true)
    try {
      const nextImages = (overrides?.pageImages ?? paperPageImages).map((img, idx) => ({
        pageNumber: idx + 1,
        ...(img.storageKey ? { storageKey: img.storageKey } : {}),
        ...(img.url ? { url: img.url } : {}),
        alt: img.alt.trim() || `${code} ${activePaper.sessionLabel} page ${idx + 1}`,
        ...(img.caption?.trim() ? { caption: img.caption.trim() } : {}),
      }))
      const rawPdfUrl = overrides?.pdfPublicUrl !== undefined ? overrides.pdfPublicUrl : paperPdfUrl.trim() || null
      await apiFetch(`/admin/subjects/${slug}/pyqs/${activePaper.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: overrides?.status ?? paperStatus,
          pdfPublicUrl: rawPdfUrl,
          pdfStorageKey: overrides?.pdfStorageKey !== undefined ? overrides.pdfStorageKey : paperPdfStorageKey,
          pageImages: nextImages,
        }),
      })
      pushToast(
        overrides?.status ? `Paper status set to ${overrides.status}` : 'PYQ paper saved',
        'success',
      )
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to save paper', 'error')
    } finally {
      setPaperSaving(false)
    }
  }

  async function handleDeletePaper() {
    if (!activePaper) return
    try {
      await apiFetch(`/admin/subjects/${slug}/pyqs/${activePaper.id}`, { method: 'DELETE' })
      setActivePaperId('')
      pushToast('PYQ paper deleted', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Delete paper failed', 'error')
    }
  }

  async function handleUploadPaperPdf(file: File) {
    if (!activePaper) return
    setPaperUploading(true)
    try {
      const res = await uploadFileToR2(file, 'pyq-pdf', slug)
      setPaperPdfUrl(res.publicUrl)
      setPaperPdfStorageKey(res.storageKey)
      pushToast('PDF uploaded — click Save Paper to persist', 'success')
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'PDF upload failed', 'error')
    } finally {
      setPaperUploading(false)
    }
  }

  async function handleUploadPaperScans(files: File[]) {
    if (!activePaper || files.length === 0) return
    setPaperUploading(true)
    try {
      const uploaded: AdminPyqPageImage[] = []
      const baseIndex = paperPageImages.length
      for (const file of files) {
        const res = await uploadFileToR2(file, 'pyq-scan', slug)
        uploaded.push({
          pageNumber: baseIndex + uploaded.length + 1,
          storageKey: res.storageKey,
          url: res.publicUrl,
          alt: `${code} ${activePaper.sessionLabel} paper page ${baseIndex + uploaded.length + 1}`,
        })
      }
      setPaperPageImages((prev) => [...prev, ...uploaded])
      pushToast(`Uploaded ${uploaded.length} scan${uploaded.length === 1 ? '' : 's'} — click Save Paper`, 'success')
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Scan upload failed', 'error')
    } finally {
      setPaperUploading(false)
    }
  }

  function movePaperImage(index: number, direction: -1 | 1) {
    setPaperPageImages((prev) => {
      const target = index + direction
      if (target < 0 || target >= prev.length) return prev
      const copy = [...prev]
      const current = copy[index]
      const swapped = copy[target]
      if (!current || !swapped) return prev
      copy[index] = swapped
      copy[target] = current
      return copy.map((img, idx) => ({ ...img, pageNumber: idx + 1 }))
    })
  }

  function removePaperImage(index: number) {
    setPaperPageImages((prev) =>
      prev.filter((_, i) => i !== index).map((img, idx) => ({ ...img, pageNumber: idx + 1 })),
    )
  }

  function startEditSolvedItem(item: AdminPyqPaper['solvedItems'][number]) {
    setEditingItemId(item.id)
    setEditItemQNo(item.qNo)
    setEditItemUnit(item.unitNumber)
    setEditItemMarks(item.marks)
    setEditItemText(item.questionText)
    setEditItemSteps(item.solutionSteps.join('\n'))
    setEditItemTip(item.examTip ?? '')
  }

  async function handleSaveSolvedItemEdit(itemId: string) {
    if (!activePaper) return
    try {
      await apiFetch(`/admin/subjects/${slug}/pyqs/${activePaper.id}/items/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          qNo: editItemQNo.trim(),
          unitNumber: editItemUnit,
          marks: editItemMarks,
          questionText: editItemText.trim(),
          solutionSteps: editItemSteps
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          examTip: editItemTip.trim() || null,
        }),
      })
      setEditingItemId(null)
      pushToast('Solved item updated', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Update failed', 'error')
    }
  }

  async function handleDeleteSolvedItem(itemId: string) {
    if (!activePaper) return
    try {
      await apiFetch(`/admin/subjects/${slug}/pyqs/${activePaper.id}/items/${itemId}`, {
        method: 'DELETE',
      })
      pushToast('Solved item removed', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Delete failed', 'error')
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
    const cleanBlocks = revisions.map((r, i) => ({
      unitNumber: r.unitNumber,
      heading: r.heading.trim(),
      bullets: cleanLines(r.bullets),
      formulas: cleanLines(r.formulas),
      sortOrder: i,
    }))
    if (cleanBlocks.some((b) => !b.heading)) {
      pushToast('Give every note block a heading before saving', 'error')
      return
    }
    setNotesSaving(true)
    try {
      await apiFetch(`/admin/subjects/${slug}/revision-blocks`, {
        method: 'PUT',
        body: JSON.stringify({ blocks: cleanBlocks }),
      })
      pushToast('Notes saved', 'success')
      void loadDetail()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to save notes', 'error')
    } finally {
      setNotesSaving(false)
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

          {canDelete ? (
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
            ['overview', 'Overview & Syllabus'],
            ['questions', `Questions & Diagrams (${detail.questions.length})`],
            ['pyqs', `PYQ Papers (${detail.pyqPapers.length})`],
            ['notes', `Notes & Revision Sheets (${detail.revisionBlocks.length})`],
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
                  Units, Weightage & Syllabus (Units 1–5)
                </h2>
                <p className="font-mono text-[10.5px] text-[var(--lo-muted)]">
                  Weight sum: {totalWeight}% {totalWeight === 100 ? '· OK' : '· target 100%'} · Add
                  syllabus topics one per line (shown on the public Syllabus tab)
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
                <div key={u.unitNumber} className="space-y-3 py-4">
                  <div className="flex flex-wrap items-center gap-3">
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
                      placeholder={`Unit ${u.unitNumber} title`}
                      className="lo-input min-w-[200px] flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium"
                    />
                    <PrecisionTickMeter value={u.repeatPercent} label="repeat" />
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    <label className="block">
                      <span className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                        Marks asked
                      </span>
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
                        className="lo-input mt-1 w-full rounded-lg px-2 py-1.5 font-mono text-xs"
                      />
                    </label>
                    <label className="block">
                      <span className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                        Weight %
                      </span>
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
                        className="lo-input mt-1 w-full rounded-lg px-2 py-1.5 font-mono text-xs"
                      />
                    </label>
                    <label className="block">
                      <span className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                        Repeat %
                      </span>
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
                        className="lo-input mt-1 w-full rounded-lg px-2 py-1.5 font-mono text-xs"
                      />
                    </label>
                    <label className="block">
                      <span className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                        Est. minutes
                      </span>
                      <input
                        type="number"
                        min={5}
                        max={600}
                        value={u.estStudyMinutes}
                        onChange={(e) =>
                          setUnits((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, estStudyMinutes: Number(e.target.value) }
                                : row,
                            ),
                          )
                        }
                        className="lo-input mt-1 w-full rounded-lg px-2 py-1.5 font-mono text-xs"
                      />
                    </label>
                    <label className="block">
                      <span className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                        MST tag
                      </span>
                      <select
                        value={u.mstTag}
                        onChange={(e) =>
                          setUnits((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, mstTag: e.target.value as MstTag } : row,
                            ),
                          )
                        }
                        className="lo-input mt-1 w-full rounded-lg px-2 py-1.5 text-xs"
                      >
                        <option value="MST-1">MST-1</option>
                        <option value="MST-2">MST-2</option>
                        <option value="End-Sem">End-Sem</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                        Syllabus topics (one per line)
                      </span>
                      <textarea
                        rows={3}
                        value={u.syllabusTopics.join('\n')}
                        onChange={(e) =>
                          setUnits((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, syllabusTopics: e.target.value.split('\n') }
                                : row,
                            ),
                          )
                        }
                        placeholder={'Phases of a compiler\nBootstrapping\nLexical analyzer'}
                        className="lo-input mt-1 w-full rounded-lg px-2.5 py-1.5 text-xs leading-relaxed"
                      />
                    </label>
                    <label className="block">
                      <span className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                        High-repeat topics (one per line)
                      </span>
                      <textarea
                        rows={3}
                        value={u.highRepeatTopics.join('\n')}
                        onChange={(e) =>
                          setUnits((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? { ...row, highRepeatTopics: e.target.value.split('\n') }
                                : row,
                            ),
                          )
                        }
                        placeholder={'Topics that appear most often in PYQs'}
                        className="lo-input mt-1 w-full rounded-lg px-2.5 py-1.5 text-xs leading-relaxed"
                      />
                    </label>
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
              const isEditing = editingQId === q.id
              return (
                <article key={q.id} className="lo-card space-y-3 rounded-xl p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                      <span className="text-[var(--lo-accent)]">U{q.unitNumber}</span>
                      <span className="text-[var(--lo-coral)]">Asked {q.askedCount}×</span>
                      <span className="text-[var(--lo-muted)]">
                        {q.marks}m · {q.estMinutes} min
                      </span>
                      {q.sessions.length > 0 ? (
                        <span className="text-[var(--lo-muted)]">· {q.sessions.join(', ')}</span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setDiagTargetQ(q.id)
                          setDiagTargetItemId('')
                        }}
                        className="text-[var(--lo-accent)] hover:underline"
                      >
                        + Diagram
                      </button>
                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingQId(null) : startEditQuestion(q))}
                        className="text-[var(--lo-text)] hover:text-[var(--lo-accent)]"
                      >
                        {isEditing ? 'Cancel' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="text-[var(--lo-coral)] hover:opacity-80"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 border-t border-[var(--lo-border)] pt-3">
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <input
                          type="number"
                          min={1}
                          max={5}
                          value={editQUnit}
                          onChange={(e) => setEditQUnit(Number(e.target.value))}
                          className="lo-input rounded-lg px-2 py-1 text-xs"
                          title="Unit"
                        />
                        <input
                          type="number"
                          value={editQMarks}
                          onChange={(e) => setEditQMarks(Number(e.target.value))}
                          className="lo-input rounded-lg px-2 py-1 text-xs"
                          title="Marks"
                        />
                        <input
                          type="number"
                          value={editQMinutes}
                          onChange={(e) => setEditQMinutes(Number(e.target.value))}
                          className="lo-input rounded-lg px-2 py-1 text-xs"
                          title="Est minutes"
                        />
                        <input
                          value={editQSessions}
                          onChange={(e) => setEditQSessions(e.target.value)}
                          placeholder="Dec 2024, Jun 2023"
                          className="lo-input rounded-lg px-2 py-1 text-xs"
                          title="Sessions (auto-computes askedCount)"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={editQText}
                        onChange={(e) => setEditQText(e.target.value)}
                        className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                        placeholder="Question prompt..."
                      />
                      <textarea
                        rows={4}
                        value={editQAnswers}
                        onChange={(e) => setEditQAnswers(e.target.value)}
                        className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                        placeholder="English answer points (one per line)..."
                      />
                      <textarea
                        rows={3}
                        value={editQHinglish}
                        onChange={(e) => setEditQHinglish(e.target.value)}
                        className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                        placeholder="Hinglish summary points (one per line)..."
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveQuestionEdit(q.id)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
                      >
                        <Save className="h-3.5 w-3.5" />
                        Save Changes
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="whitespace-pre-line font-reading text-base leading-relaxed text-[var(--lo-text)]">
                        {q.questionText}
                      </p>
                      {q.answerPoints.length > 0 ? (
                        <ul className="list-disc space-y-1 pl-5 text-xs text-[var(--lo-muted)]">
                          {q.answerPoints.slice(0, 3).map((pt) => (
                            <li key={pt}>{pt}</li>
                          ))}
                          {q.answerPoints.length > 3 ? (
                            <li className="font-mono text-[10px]">
                              +{q.answerPoints.length - 3} more points
                            </li>
                          ) : null}
                        </ul>
                      ) : null}
                    </>
                  )}

                  {attached.length > 0 ? (
                    <div className="space-y-3 border-t border-[var(--lo-border)] pt-3">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--lo-accent)]">
                        Diagram{attached.length > 1 ? 's' : ''} for this question ({attached.length})
                      </p>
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

                  {diagTargetQ === q.id ? (
                    <form
                      onSubmit={handleAttachDiagram}
                      className="space-y-2.5 rounded-lg border border-[var(--lo-accent-border)] bg-[var(--lo-accent-soft)]/30 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-mono text-[10.5px] font-semibold uppercase text-[var(--lo-accent)]">
                          Attach Diagram to this Question
                        </p>
                        <button
                          type="button"
                          onClick={() => setDiagTargetQ('')}
                          className="text-[10.5px] text-[var(--lo-muted)]"
                        >
                          Close
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <input
                          required
                          value={diagTitle}
                          onChange={(e) => setDiagTitle(e.target.value)}
                          placeholder="Diagram title"
                          className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
                        />
                        <input
                          required
                          value={diagAlt}
                          onChange={(e) => setDiagAlt(e.target.value)}
                          placeholder="Alt text"
                          className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
                        />
                        <select
                          value={diagMode}
                          onChange={(e) => setDiagMode(e.target.value as DiagramRenderMode)}
                          className="lo-input rounded-lg px-2 py-1.5 text-xs"
                        >
                          <option value="themed-svg">themed-svg</option>
                          <option value="line-art">line-art</option>
                          <option value="framed-paper">framed-paper</option>
                        </select>
                      </div>
                      <input
                        required
                        value={diagCaption}
                        onChange={(e) => setDiagCaption(e.target.value)}
                        placeholder="Caption"
                        className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <UploadDropzone
                        accept="image/png,image/jpeg,image/webp"
                        label="Upload diagram image (PNG/JPG/WEBP)"
                        onFiles={(files) => {
                          const file = files[0]
                          if (file) void handleUploadDiagramFile(file)
                        }}
                      />
                      <textarea
                        rows={2}
                        value={diagSvg}
                        onChange={(e) => setDiagSvg(e.target.value)}
                        placeholder="Or paste inline <svg>...</svg>"
                        className="lo-input w-full rounded-lg px-2.5 py-1.5 font-mono text-xs"
                      />
                      <button
                        type="submit"
                        className="inline-flex h-7 items-center rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
                      >
                        Save Diagram
                      </button>
                    </form>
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
            <div className="space-y-2">
              <input
                value={diagUrl}
                onChange={(e) => setDiagUrl(e.target.value)}
                placeholder="Image URL (or drop / paste below)"
                className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
              />
              <UploadDropzone
                accept="image/png,image/jpeg,image/webp"
                label="Upload diagram image (PNG/JPG/WEBP)"
                onFiles={(files) => {
                  const file = files[0]
                  if (file) void handleUploadDiagramFile(file)
                }}
              />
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
            <div className="lo-card space-y-5 rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--lo-text)]">
                    {activePaper.sessionLabel} — {activePaper.paperCode}
                  </h2>
                  <p className="mt-0.5 font-mono text-[10.5px] uppercase text-[var(--lo-muted)]">
                    {paperPageImages.length} scan{paperPageImages.length === 1 ? '' : 's'} ·{' '}
                    {activePaper.solvedItems.length} solved items
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={paperStatus}
                    onChange={(e) => {
                      const next = e.target.value as PublishStatus
                      setPaperStatus(next)
                      void handleSavePaper({ status: next })
                    }}
                    aria-label="PYQ paper status"
                    className="lo-input rounded-lg px-2.5 py-1.5 font-mono text-xs uppercase"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                  <button
                    type="button"
                    disabled={paperSaving || paperUploading}
                    onClick={() => void handleSavePaper()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B] disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {paperSaving ? 'Saving...' : 'Save Paper'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeletePaper()}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--lo-coral)]/40 px-2.5 text-xs text-[var(--lo-coral)] hover:bg-[var(--lo-coral-soft)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              {/* Original Paper PDF */}
              <div className="space-y-2 border-t border-[var(--lo-border)] pt-4">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--lo-muted)]">
                  Original Paper PDF
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={paperPdfUrl}
                    onChange={(e) => setPaperPdfUrl(e.target.value)}
                    placeholder="PDF URL (or drop below)"
                    className="lo-input min-w-[220px] flex-1 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                  {paperPdfUrl ? (
                    <a
                      href={paperPdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--lo-border)] px-2.5 text-xs text-[var(--lo-accent)]"
                    >
                      Open
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
                <UploadDropzone
                  accept="application/pdf"
                  disabled={paperUploading}
                  label={paperUploading ? 'Uploading PDF...' : 'Upload original paper PDF'}
                  hint="Click or drag & drop PDF"
                  onFiles={(files) => {
                    const file = files[0]
                    if (file) void handleUploadPaperPdf(file)
                  }}
                />
              </div>

              {/* Scanned Paper Sheet Images */}
              <div className="space-y-3 border-t border-[var(--lo-border)] pt-4">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--lo-muted)]">
                  Scanned Paper Sheets (Page 1 → N)
                </p>
                <UploadDropzone
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  disabled={paperUploading}
                  label={paperUploading ? 'Uploading scans...' : 'Upload paper sheet scan(s) (PNG/JPG/WEBP)'}
                  hint="Click, drag & drop multiple pages, or focus & press Ctrl+V"
                  onFiles={(files) => void handleUploadPaperScans(files)}
                />

                {paperPageImages.length > 0 ? (
                  <div className="space-y-2">
                    {paperPageImages.map((img, idx) => (
                      <div
                        key={`${img.url ?? img.storageKey ?? 'page'}-${idx}`}
                        className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--lo-border)] p-2.5"
                      >
                        <span className="w-8 font-mono text-xs text-[var(--lo-accent)]">
                          P{idx + 1}
                        </span>
                        {img.url ? (
                          <a href={img.url} target="_blank" rel="noreferrer" className="shrink-0">
                            <img
                              src={img.url}
                              alt={img.alt}
                              className="h-14 w-11 rounded border border-[var(--lo-border)] object-cover"
                            />
                          </a>
                        ) : null}
                        <input
                          value={img.alt}
                          onChange={(e) =>
                            setPaperPageImages((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, alt: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder="Accessible alt text"
                          className="lo-input min-w-[180px] flex-1 rounded-lg px-2.5 py-1.5 text-xs"
                        />
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => movePaperImage(idx, -1)}
                            aria-label="Move page up"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--lo-border)] text-[var(--lo-muted)] hover:text-[var(--lo-text)] disabled:opacity-40"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === paperPageImages.length - 1}
                            onClick={() => movePaperImage(idx, 1)}
                            aria-label="Move page down"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--lo-border)] text-[var(--lo-muted)] hover:text-[var(--lo-text)] disabled:opacity-40"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePaperImage(idx)}
                            aria-label="Remove page"
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--lo-coral)]/30 text-[var(--lo-coral)] hover:bg-[var(--lo-coral-soft)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--lo-muted)]">
                    No paper scans uploaded yet. Upload PNG/JPG/WEBP pages above and click Save Paper.
                  </p>
                )}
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
                {activePaper.solvedItems.map((item) => {
                  const attached = detail.diagrams.filter((d) => d.pyqSolvedItemId === item.id)
                  const isEditing = editingItemId === item.id
                  return (
                    <div key={item.id} className="space-y-3 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <p className="font-mono text-[10.5px] text-[var(--lo-accent)]">
                          {item.qNo} · U{item.unitNumber} · {item.marks}m
                        </p>
                        <div className="flex items-center gap-3 font-mono text-[10.5px]">
                          <button
                            type="button"
                            onClick={() => {
                              setDiagTargetItemId(item.id)
                              setDiagTargetQ('')
                            }}
                            className="text-[var(--lo-accent)] hover:underline"
                          >
                            + Diagram
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              isEditing ? setEditingItemId(null) : startEditSolvedItem(item)
                            }
                            className="text-[var(--lo-text)] hover:text-[var(--lo-accent)]"
                          >
                            {isEditing ? 'Cancel' : 'Edit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSolvedItem(item.id)}
                            className="text-[var(--lo-coral)] hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2 rounded-lg border border-[var(--lo-border)] p-3">
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              value={editItemQNo}
                              onChange={(e) => setEditItemQNo(e.target.value)}
                              placeholder="1. (a)"
                              className="lo-input rounded-lg px-2 py-1 font-mono text-xs"
                            />
                            <input
                              type="number"
                              min={1}
                              max={5}
                              value={editItemUnit}
                              onChange={(e) => setEditItemUnit(Number(e.target.value))}
                              className="lo-input rounded-lg px-2 py-1 text-xs"
                            />
                            <input
                              type="number"
                              value={editItemMarks}
                              onChange={(e) => setEditItemMarks(Number(e.target.value))}
                              className="lo-input rounded-lg px-2 py-1 text-xs"
                            />
                          </div>
                          <textarea
                            rows={2}
                            value={editItemText}
                            onChange={(e) => setEditItemText(e.target.value)}
                            placeholder="Line 1: English question&#10;Line 2: Hindi translation (optional)"
                            className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                          />
                          <textarea
                            rows={3}
                            value={editItemSteps}
                            onChange={(e) => setEditItemSteps(e.target.value)}
                            placeholder="Solution steps (one per line)..."
                            className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                          />
                          <input
                            value={editItemTip}
                            onChange={(e) => setEditItemTip(e.target.value)}
                            placeholder="Exam tip (optional)"
                            className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveSolvedItemEdit(item.id)}
                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
                          >
                            <Save className="h-3 w-3" />
                            Save Item
                          </button>
                        </div>
                      ) : (
                        <>
                          <p className="whitespace-pre-line text-sm font-medium text-[var(--lo-text)]">
                            {item.questionText}
                          </p>
                          {item.solutionSteps.length > 0 ? (
                            <p className="text-xs text-[var(--lo-muted)]">
                              {item.solutionSteps.length} solution step
                              {item.solutionSteps.length === 1 ? '' : 's'}
                            </p>
                          ) : null}
                        </>
                      )}

                      {attached.length > 0 ? (
                        <div className="space-y-2 border-t border-[var(--lo-border)] pt-2">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--lo-accent)]">
                            Diagram{attached.length > 1 ? 's' : ''} for {item.qNo}
                          </p>
                          {attached.map((d) => (
                            <div key={d.id} className="space-y-1.5">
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
                                onClick={() => void handleDeleteDiagram(d.id)}
                                className="font-mono text-[10px] text-[var(--lo-coral)]"
                              >
                                Remove diagram
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      {diagTargetItemId === item.id ? (
                        <form
                          onSubmit={handleAttachDiagram}
                          className="space-y-2 rounded-lg border border-[var(--lo-accent-border)] bg-[var(--lo-accent-soft)]/30 p-3"
                        >
                          <div className="flex items-center justify-between">
                            <p className="font-mono text-[10px] font-semibold uppercase text-[var(--lo-accent)]">
                              Attach Diagram to {item.qNo}
                            </p>
                            <button
                              type="button"
                              onClick={() => setDiagTargetItemId('')}
                              className="text-[10.5px] text-[var(--lo-muted)]"
                            >
                              Close
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              required
                              value={diagTitle}
                              onChange={(e) => setDiagTitle(e.target.value)}
                              placeholder="Diagram title"
                              className="lo-input rounded-lg px-2 py-1 text-xs"
                            />
                            <input
                              required
                              value={diagAlt}
                              onChange={(e) => setDiagAlt(e.target.value)}
                              placeholder="Alt text"
                              className="lo-input rounded-lg px-2 py-1 text-xs"
                            />
                          </div>
                          <input
                            required
                            value={diagCaption}
                            onChange={(e) => setDiagCaption(e.target.value)}
                            placeholder="Caption"
                            className="lo-input w-full rounded-lg px-2 py-1 text-xs"
                          />
                          <UploadDropzone
                            accept="image/png,image/jpeg,image/webp"
                            label="Upload diagram image (PNG/JPG/WEBP)"
                            onFiles={(files) => {
                              const file = files[0]
                              if (file) void handleUploadDiagramFile(file)
                            }}
                          />
                          <button
                            type="submit"
                            className="inline-flex h-7 items-center rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
                          >
                            Save Diagram
                          </button>
                        </form>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Tab 4: Notes & Revision Sheets */}
      {tab === 'notes' ? (
        <div className="space-y-4">
          <div className="lo-card space-y-4 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[var(--lo-text)]">
                  Notes & Revision Sheets
                </h2>
                <p className="mt-0.5 text-xs text-[var(--lo-muted)]">
                  Each block becomes one revision sheet on the public Notes tab. Use the unit
                  selector to group sheets under Units 1–5.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setRevisions((prev) => [
                      ...prev,
                      {
                        unitNumber: 1,
                        heading: '',
                        bullets: [],
                        formulas: [],
                        sortOrder: prev.length,
                      },
                    ])
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--lo-border-strong)] px-2.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Note
                </button>
                <button
                  type="button"
                  disabled={notesSaving}
                  onClick={() => void handleSaveRevisions()}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B] disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {notesSaving ? 'Saving...' : 'Save Notes'}
                </button>
              </div>
            </div>

            {revisions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--lo-border-strong)] px-4 py-8 text-center">
                <p className="text-sm font-medium text-[var(--lo-text)]">No notes added yet</p>
                <p className="mx-auto mt-1 max-w-md text-xs text-[var(--lo-muted)]">
                  Click “Add Note” to create the first note or revision sheet for this subject.
                  Add a heading, optional formula, and one bullet point per line.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {revisions.map((block, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-lg border border-[var(--lo-border)] p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={block.unitNumber}
                        onChange={(e) =>
                          setRevisions((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, unitNumber: Number(e.target.value) } : r,
                            ),
                          )
                        }
                        aria-label="Unit number"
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
                        placeholder="Note / revision sheet heading"
                        className="lo-input min-w-[180px] flex-1 rounded-lg px-2.5 py-1 text-xs font-medium"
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
                      rows={4}
                      value={block.bullets.join('\n')}
                      onChange={(e) =>
                        setRevisions((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, bullets: e.target.value.split('\n') } : r,
                          ),
                        )
                      }
                      placeholder={'Note points (one per line)\nExample: Phases of a compiler — lexical, syntax, semantic, ICG, optimizer, codegen'}
                      className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs leading-relaxed"
                    />
                    <textarea
                      rows={2}
                      value={block.formulas.join('\n')}
                      onChange={(e) =>
                        setRevisions((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, formulas: e.target.value.split('\n') } : r,
                          ),
                        )
                      }
                      placeholder="Key formulas / rules (optional, one per line)"
                      className="lo-input w-full rounded-lg px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                ))}
              </div>
            )}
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
