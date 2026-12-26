import fs from 'node:fs/promises'
import path from 'node:path'
import {
  BRANCHES,
  type BulkImportPayload,
  type FeedbackItem,
  type FeedbackStatus,
  type PyqPaperRecord,
  type SubjectQuestion,
  type SubjectRecord,
} from '@/lib/schema'
import { SEED_FEEDBACK, SEED_SUBJECTS } from '@/lib/seed-data'

const RUNTIME_DIR = path.join(process.cwd(), 'data', 'runtime')
const CATALOG_FILE = path.join(RUNTIME_DIR, 'catalog.json')
const FEEDBACK_FILE = path.join(RUNTIME_DIR, 'feedback.json')

let memoryCatalog: SubjectRecord[] | null = null
let memoryFeedback: FeedbackItem[] | null = null

export interface DashboardStats {
  totalSubjects: number
  totalQuestions: number
  totalDiagrams: number
  totalPyqs: number
  openFeedback: number
  branchCoverage: {
    id: string
    label: string
    shortLabel: string
    subjects: number
    pyqs: number
  }[]
  seoReadinessQueue: {
    slug: string
    code: string
    title: string
    issues: string[]
  }[]
}

export interface CatalogStore {
  getDashboardStats: () => Promise<DashboardStats>
  listSubjects: (filter?: {
    branch?: string
    sem?: string
    q?: string
  }) => Promise<SubjectRecord[]>
  getSubject: (slug: string) => Promise<SubjectRecord | null>
  upsertSubject: (record: SubjectRecord) => Promise<SubjectRecord>
  deleteSubject: (slug: string) => Promise<boolean>
  upsertQuestion: (
    slug: string,
    question: SubjectQuestion,
  ) => Promise<SubjectRecord | null>
  deleteQuestion: (
    slug: string,
    questionId: string,
  ) => Promise<SubjectRecord | null>
  upsertPyqPaper: (
    slug: string,
    paper: PyqPaperRecord,
  ) => Promise<SubjectRecord | null>
  deletePyqPaper: (
    slug: string,
    paperId: string,
  ) => Promise<SubjectRecord | null>
  bulkImport: (
    payload: BulkImportPayload,
    dryRun: boolean,
  ) => Promise<{
    summary: {
      subjectsAdded: number
      subjectsUpdated: number
      questionsAdded: number
      diagramsAdded: number
      pyqsAdded: number
    }
    warnings: string[]
    committed: boolean
  }>
  exportFullCatalog: () => Promise<{
    exportedAt: string
    version: string
    subjects: SubjectRecord[]
  }>
  listFeedback: (filter?: {
    status?: string
    category?: string
  }) => Promise<FeedbackItem[]>
  updateFeedbackStatus: (
    id: string,
    status: FeedbackStatus,
  ) => Promise<FeedbackItem | null>
}

async function readJsonFile<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf-8')
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

async function writeJsonFile<T>(filePath: string, data: T): Promise<void> {
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true })
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8')
  } catch {
    // Graceful read-only filesystem fallback (data stays in memory)
  }
}

async function loadCatalog(): Promise<SubjectRecord[]> {
  if (memoryCatalog) return memoryCatalog
  const fromDisk = await readJsonFile<SubjectRecord[] | null>(CATALOG_FILE, null)
  if (fromDisk && Array.isArray(fromDisk)) {
    memoryCatalog = fromDisk
    return memoryCatalog
  }
  memoryCatalog = structuredClone(SEED_SUBJECTS)
  await writeJsonFile(CATALOG_FILE, memoryCatalog)
  return memoryCatalog
}

async function saveCatalog(items: SubjectRecord[]): Promise<void> {
  memoryCatalog = items
  await writeJsonFile(CATALOG_FILE, items)
}

async function loadFeedback(): Promise<FeedbackItem[]> {
  if (memoryFeedback) return memoryFeedback
  const fromDisk = await readJsonFile<FeedbackItem[] | null>(FEEDBACK_FILE, null)
  if (fromDisk && Array.isArray(fromDisk)) {
    memoryFeedback = fromDisk
    return memoryFeedback
  }
  memoryFeedback = structuredClone(SEED_FEEDBACK)
  await writeJsonFile(FEEDBACK_FILE, memoryFeedback)
  return memoryFeedback
}

async function saveFeedback(items: FeedbackItem[]): Promise<void> {
  memoryFeedback = items
  await writeJsonFile(FEEDBACK_FILE, items)
}

/** Optional ISR webhook firing against the main LastOption student site. */
export async function triggerMainSiteRevalidate(paths: string[]): Promise<void> {
  const url = process.env.MAIN_SITE_REVALIDATE_URL?.trim()
  const secret = process.env.MAIN_SITE_REVALIDATE_SECRET?.trim()
  if (!url || !secret) return
  try {
    await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secret}`,
      },
      body: JSON.stringify({ paths }),
    })
  } catch {
    // Non-blocking best-effort webhook
  }
}

function countDiagrams(subject: SubjectRecord): number {
  const qCount = subject.questions.reduce(
    (sum, q) => sum + (q.diagrams?.length ?? 0),
    0,
  )
  const pCount = subject.pyqPapers.reduce(
    (sum, p) =>
      sum +
      p.solvedQuestions.reduce((s, sq) => s + (sq.diagrams?.length ?? 0), 0),
    0,
  )
  return qCount + pCount
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const [subjects, feedback] = await Promise.all([loadCatalog(), loadFeedback()])

  const totalQuestions = subjects.reduce((sum, s) => sum + s.questions.length, 0)
  const totalDiagrams = subjects.reduce((sum, s) => sum + countDiagrams(s), 0)
  const totalPyqs = subjects.reduce((sum, s) => sum + s.pyqPapers.length, 0)
  const openFeedback = feedback.filter((f) => f.status === 'open').length

  const branchCoverage = BRANCHES.map((branch) => {
    const matching = subjects.filter((s) => s.branch === branch.id)
    return {
      id: branch.id,
      label: branch.label,
      shortLabel: branch.shortLabel,
      subjects: matching.length,
      pyqs: matching.reduce((sum, s) => sum + s.pyqPapers.length, 0),
    }
  })

  const staleThresholdMs = 1000 * 60 * 60 * 24 * 90
  const now = Date.now()
  const seoReadinessQueue = subjects
    .map((s) => {
      const issues: string[] = []
      if (!s.entitySummary || s.entitySummary.trim().length < 60) {
        issues.push('Short/missing entitySummary')
      }
      if (countDiagrams(s) === 0) issues.push('0 diagrams')
      if (s.pyqPapers.length === 0) issues.push('0 solved PYQs')
      const verifiedDate = Date.parse(s.lastVerified)
      if (Number.isNaN(verifiedDate) || now - verifiedDate > staleThresholdMs) {
        issues.push('Stale lastVerified')
      }
      return { slug: s.slug, code: s.code, title: s.title, issues }
    })
    .filter((entry) => entry.issues.length > 0)

  return {
    totalSubjects: subjects.length,
    totalQuestions,
    totalDiagrams,
    totalPyqs,
    openFeedback,
    branchCoverage,
    seoReadinessQueue,
  }
}

export async function listSubjects(filter?: {
  branch?: string
  sem?: string
  q?: string
}): Promise<SubjectRecord[]> {
  const subjects = await loadCatalog()
  return subjects.filter((s) => {
    if (filter?.branch && filter.branch !== 'all' && s.branch !== filter.branch) {
      return false
    }
    if (filter?.sem && filter.sem !== 'all' && s.sem !== filter.sem) {
      return false
    }
    if (filter?.q) {
      const q = filter.q.trim().toLowerCase()
      if (
        !s.code.toLowerCase().includes(q) &&
        !s.title.toLowerCase().includes(q) &&
        !s.slug.toLowerCase().includes(q)
      ) {
        return false
      }
    }
    return true
  })
}

export async function getSubject(slug: string): Promise<SubjectRecord | null> {
  const subjects = await loadCatalog()
  const norm = slug.trim().toLowerCase()
  return (
    subjects.find((s) => s.slug === norm || s.code.toLowerCase() === norm) ??
    null
  )
}

export async function upsertSubject(
  record: SubjectRecord,
): Promise<SubjectRecord> {
  const subjects = await loadCatalog()
  const idx = subjects.findIndex((s) => s.slug === record.slug)
  if (idx >= 0) {
    subjects[idx] = record
  } else {
    subjects.push(record)
  }
  await saveCatalog(subjects)
  await triggerMainSiteRevalidate([
    `/rgpv`,
    `/rgpv/${record.branch}/${record.sem}/${record.slug}`,
  ])
  return record
}

export async function deleteSubject(slug: string): Promise<boolean> {
  const subjects = await loadCatalog()
  const next = subjects.filter((s) => s.slug !== slug)
  if (next.length === subjects.length) return false
  await saveCatalog(next)
  return true
}

export async function upsertQuestion(
  slug: string,
  question: SubjectQuestion,
): Promise<SubjectRecord | null> {
  const subjects = await loadCatalog()
  const idx = subjects.findIndex((s) => s.slug === slug)
  if (idx < 0) return null
  const subject = subjects[idx]
  const qIdx = subject.questions.findIndex((q) => q.id === question.id)
  const nextQuestions = [...subject.questions]
  if (qIdx >= 0) nextQuestions[qIdx] = question
  else nextQuestions.push(question)
  subjects[idx] = { ...subject, questions: nextQuestions }
  await saveCatalog(subjects)
  return subjects[idx]
}

export async function deleteQuestion(
  slug: string,
  questionId: string,
): Promise<SubjectRecord | null> {
  const subjects = await loadCatalog()
  const idx = subjects.findIndex((s) => s.slug === slug)
  if (idx < 0) return null
  const subject = subjects[idx]
  subjects[idx] = {
    ...subject,
    questions: subject.questions.filter((q) => q.id !== questionId),
  }
  await saveCatalog(subjects)
  return subjects[idx]
}

export async function upsertPyqPaper(
  slug: string,
  paper: PyqPaperRecord,
): Promise<SubjectRecord | null> {
  const subjects = await loadCatalog()
  const idx = subjects.findIndex((s) => s.slug === slug)
  if (idx < 0) return null
  const subject = subjects[idx]
  const pIdx = subject.pyqPapers.findIndex((p) => p.id === paper.id)
  const nextPapers = [...subject.pyqPapers]
  if (pIdx >= 0) nextPapers[pIdx] = paper
  else nextPapers.unshift(paper)
  subjects[idx] = { ...subject, pyqPapers: nextPapers }
  await saveCatalog(subjects)
  return subjects[idx]
}

export async function deletePyqPaper(
  slug: string,
  paperId: string,
): Promise<SubjectRecord | null> {
  const subjects = await loadCatalog()
  const idx = subjects.findIndex((s) => s.slug === slug)
  if (idx < 0) return null
  const subject = subjects[idx]
  subjects[idx] = {
    ...subject,
    pyqPapers: subject.pyqPapers.filter((p) => p.id !== paperId),
  }
  await saveCatalog(subjects)
  return subjects[idx]
}

export async function bulkImport(payload: BulkImportPayload, dryRun: boolean) {
  const warnings: string[] = []
  const summary = {
    subjectsAdded: 0,
    subjectsUpdated: 0,
    questionsAdded: 0,
    diagramsAdded: 0,
    pyqsAdded: 0,
  }

  const subjects = await loadCatalog()

  const inspectSubjectWarnings = (s: SubjectRecord) => {
    if (!s.entitySummary || s.entitySummary.trim().length < 40) {
      warnings.push(`${s.code}: missing or short entitySummary`)
    }
    for (const q of s.questions) {
      if (q.sessions.length === 0) {
        warnings.push(`${s.code} / ${q.id}: missing sessions array`)
      }
      for (const d of q.diagrams) {
        if (!d.alt.trim()) warnings.push(`${d.id}: missing alt text`)
        if (!d.caption.trim()) warnings.push(`${d.id}: missing caption`)
      }
    }
  }

  if ('kind' in payload && payload.kind === 'questions') {
    const target = subjects.find((s) => s.slug === payload.slug)
    if (!target) {
      throw new Error(`Target subject "${payload.slug}" not found.`)
    }
    summary.questionsAdded = payload.questions.length
    summary.diagramsAdded = payload.questions.reduce(
      (sum, q) => sum + q.diagrams.length,
      0,
    )
    if (!dryRun) {
      for (const q of payload.questions) {
        await upsertQuestion(payload.slug, q)
      }
    }
  } else if ('kind' in payload && payload.kind === 'pyq') {
    const target = subjects.find((s) => s.slug === payload.slug)
    if (!target) {
      throw new Error(`Target subject "${payload.slug}" not found.`)
    }
    summary.pyqsAdded = 1
    summary.diagramsAdded = payload.paper.solvedQuestions.reduce(
      (sum, q) => sum + q.diagrams.length,
      0,
    )
    if (!dryRun) {
      await upsertPyqPaper(payload.slug, payload.paper)
    }
  } else {
    const record = 'kind' in payload ? payload.subject : payload
    inspectSubjectWarnings(record)
    const exists = subjects.some((s) => s.slug === record.slug)
    if (exists) summary.subjectsUpdated = 1
    else summary.subjectsAdded = 1
    summary.questionsAdded = record.questions.length
    summary.pyqsAdded = record.pyqPapers.length
    summary.diagramsAdded = countDiagrams(record)
    if (!dryRun) {
      await upsertSubject(record)
    }
  }

  return { summary, warnings, committed: !dryRun }
}

export async function exportFullCatalog() {
  const subjects = await loadCatalog()
  return {
    exportedAt: new Date().toISOString(),
    version: '1.0.0',
    subjects,
  }
}

export async function listFeedback(filter?: {
  status?: string
  category?: string
}): Promise<FeedbackItem[]> {
  const items = await loadFeedback()
  return items.filter((item) => {
    if (filter?.status && filter.status !== 'all' && item.status !== filter.status) {
      return false
    }
    if (
      filter?.category &&
      filter.category !== 'all' &&
      item.category !== filter.category
    ) {
      return false
    }
    return true
  })
}

export async function updateFeedbackStatus(
  id: string,
  status: FeedbackStatus,
): Promise<FeedbackItem | null> {
  const items = await loadFeedback()
  const idx = items.findIndex((i) => i.id === id)
  if (idx < 0) return null
  items[idx] = { ...items[idx], status }
  await saveFeedback(items)
  return items[idx]
}
