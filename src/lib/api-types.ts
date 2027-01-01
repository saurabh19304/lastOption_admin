export type AdminRole = 'founder' | 'manager' | 'developer' | 'editor'
export type AdminPermission =
  | 'overview.view'
  | 'subjects.read'
  | 'subjects.write'
  | 'subjects.publish'
  | 'subjects.delete'
  | 'listings.manage'
  | 'timetable.manage'
  | 'import.run'
  | 'media.read'
  | 'media.upload'
  | 'media.delete'
  | 'roster.manage'
  | 'feedback.read'
  | 'feedback.manage'
  | 'feedback.delete'
  | 'ops.audit'
  | 'ops.revalidate'
  | 'access.manage'
export type PublishStatus = 'draft' | 'published' | 'archived'
export type MstTag = 'MST-1' | 'MST-2' | 'End-Sem'
export type DiagramRenderMode = 'line-art' | 'framed-paper' | 'themed-svg'
export type ListingSlot = 'popular_now' | 'recently_indexed' | 'featured_hub'
export type MediaPurpose = 'diagram' | 'pyq-scan' | 'pyq-pdf'
export type MediaStatus = 'pending' | 'attached' | 'orphaned'
export type FeedbackCategory = 'wrong-answer' | 'missing-pyq' | 'bug' | 'feature' | 'contact'
export type FeedbackStatus = 'open' | 'resolved' | 'dismissed'

export const RGPV_BRANCHES = [
  { slug: 'first-year', label: '1st Year' },
  { slug: 'cse', label: 'CSE' },
  { slug: 'it', label: 'IT' },
  { slug: 'aiml', label: 'AIML' },
  { slug: 'ad', label: 'AD' },
  { slug: 'cy', label: 'CY' },
  { slug: 'ece', label: 'ECE' },
  { slug: 'ex', label: 'EX' },
  { slug: 'me', label: 'ME' },
  { slug: 'ce', label: 'CE' },
] as const

export interface ApiErrorEnvelope {
  error: {
    code: string
    message: string
    details?: unknown
    requestId?: string
  }
}

export interface AdminUser {
  id: string
  email: string
  name: string
  role: AdminRole
  permissions: AdminPermission[]
  mustChangePassword: boolean
  teamMemberSlug?: string | null
  lastLoginAt?: string | null
}

export interface LinkedTeamProfile {
  slug: string
  name: string
  role: string
  craft: string
  ownership: string
  bio: string
  photoUrl: string | null
  initials: string
  tier: string
  links: {
    github?: string | null
    linkedin?: string | null
    x?: string | null
    website?: string | null
  }
}

export interface AccessTeamMemberOption {
  slug: string
  name: string
  role: string
  craft: string
  photoUrl: string | null
  initials: string
}

export interface AccessAccountUser {
  id: string
  email: string
  name: string
  role: AdminRole
  permissions: AdminPermission[]
  teamMemberSlug?: string | null
  isActive: boolean
  mustChangePassword: boolean
  lastLoginAt: string | null
  createdAt: string
  activeSessionCount: number
}

export interface PermissionCatalogItem {
  key: AdminPermission
  group: string
  label: string
  description: string
}

export interface AccessCatalogResponse {
  permissions: PermissionCatalogItem[]
  rolePresets: Record<AdminRole, AdminPermission[]>
  teamMembers?: AccessTeamMemberOption[]
}

export interface CreateAccessUserResponse {
  user: AccessAccountUser
  initialPassword: string
}

export interface AdminSessionItem {
  id: string
  ipAddress: string | null
  userAgent: string | null
  createdAt: string
  expiresAt: string
  isCurrent: boolean
}

export interface OpsOverviewResponse {
  kpis: {
    totalSubjects: number
    publishedSubjects: number
    draftSubjects: number
    totalQuestions: number
    totalDiagrams: number
    publishedPyqPapers: number
    openFeedbackCount: number
    pendingMediaCount: number
  }
  branchCoverage: Array<{
    slug: string
    code: string
    name: string
    publishedSubjects: number
    draftSubjects: number
    pyqCoveredSubjects: number
  }>
  readinessQueue: Array<{
    slug: string
    code: string
    title: string
    status: PublishStatus
    issues: string[]
  }>
}

export interface AdminSubjectSummary {
  id: string
  slug: string
  code: string
  title: string
  canonicalBranchSlug: string
  canonicalSemester: number
  groupTag: 'A' | 'B' | null
  isElective: boolean
  electiveGroup: string | null
  credits: number
  schemeTheoryMarks: number
  schemeMidSemMarks: number
  schemeQuizMarks: number
  status: PublishStatus
  papersChecked: number
  repeatRatePercent: number
  entitySummary: string
  lastVerifiedAt: string | null
  publishedAt: string | null
  updatedAt: string
  counts: {
    questionCount: number
    diagramCount: number
    pyqCount: number
  }
  seoFlags: {
    missingEntitySummary: boolean
    missingDiagrams: boolean
    missingPyqs: boolean
  }
}

export interface AdminSubjectOffering {
  id?: string
  branchSlug: string
  semester: number
  isCanonical: boolean
}

export interface AdminUnitWeightage {
  id?: string
  unitNumber: number
  title: string
  marksAsked: number
  weightPercent: number
  repeatPercent: number
  estStudyMinutes: number
  mstTag: MstTag
  syllabusTopics: string[]
  highRepeatTopics: string[]
}

export interface AdminDiagram {
  id: string
  subjectId: string
  questionId: string | null
  pyqSolvedItemId: string | null
  title: string
  caption: string
  alt: string
  storageKey: string | null
  publicUrl: string | null
  svgMarkup: string | null
  renderMode: DiagramRenderMode
  aspectRatio: string | null
  sortOrder: number
}

export interface AdminQuestion {
  id: string
  subjectId: string
  unitNumber: number
  marks: number
  askedCount: number
  estMinutes: number
  sessions: string[]
  questionText: string
  answerPoints: string[]
  hinglishPoints: string[]
  examFormulaOrKey: string | null
  sortOrder: number
  isActive: boolean
}

export interface AdminPyqPageImage {
  pageNumber: number
  storageKey?: string
  url?: string
  alt: string
  caption?: string
}

export interface AdminPyqSolvedItem {
  id: string
  paperId: string
  qNo: string
  unitNumber: number
  marks: number
  questionText: string
  solutionSteps: string[]
  examTip: string | null
  sortOrder: number
}

export interface AdminPyqPaper {
  id: string
  subjectId: string
  sessionSlug: string
  sessionLabel: string
  year: number
  paperCode: string
  pdfStorageKey: string | null
  pdfPublicUrl: string | null
  pageImages: AdminPyqPageImage[]
  status: PublishStatus
  solvedItems: AdminPyqSolvedItem[]
}

export interface AdminRevisionBlock {
  id?: string
  unitNumber: number
  heading: string
  bullets: string[]
  formulas: string[]
  sortOrder: number
}

export interface AdminSubjectDetail {
  subject: Omit<AdminSubjectSummary, 'counts' | 'seoFlags'>
  offerings: AdminSubjectOffering[]
  unitWeightages: AdminUnitWeightage[]
  questions: AdminQuestion[]
  diagrams: AdminDiagram[]
  pyqPapers: AdminPyqPaper[]
  revisionBlocks: AdminRevisionBlock[]
}

export interface FeaturedListingRow {
  id: string
  slot: ListingSlot
  subjectId: string
  customBadge: string | null
  sortOrder: number
  isActive: boolean
  subjectSlug: string
  subjectCode: string
  subjectTitle: string
  subjectStatus: PublishStatus
}

export interface TimetableEntry {
  id: string
  branchSlug: string
  semester: number
  subjectId: string | null
  subjectCode: string
  subjectTitle: string
  examDate: string
  sessionTime: string
  examCycle: string
  isActive: boolean
}

export interface MediaAsset {
  id: string
  storageKey: string
  publicUrl: string
  mimeType: string
  sizeBytes: number
  purpose: MediaPurpose
  status: MediaStatus
  uploadedBy: string | null
  createdAt: string
}

export interface PresignResponse {
  assetId: string
  storageKey: string
  publicUrl: string
  uploadUrl: string
  expiresInSeconds: number
}

export interface ImportDryRunResponse {
  dryRun: boolean
  valid?: boolean
  committed?: boolean
  subjectSlug: string
  summary: {
    offerings: number
    unitWeightages: number
    questions: number
    diagrams: number
    pyqPapers: number
    solvedItems: number
    revisionBlocks: number
  }
  warnings: string[]
}

export interface FeedbackItem {
  id: string
  category: FeedbackCategory
  status: FeedbackStatus
  subjectCode: string | null
  branchSlug: string | null
  semester: number | null
  message: string
  reporterEmail: string | null
  pageUrl: string | null
  adminNote: string | null
  resolvedBy: string | null
  resolvedAt: string | null
  createdAt: string
  subject: {
    slug: string
    code: string
    title: string
  } | null
}

export interface AdminTeamMember {
  id: string
  slug: string
  name: string
  role: string
  craft: string
  ownership: string
  bio: string
  photoUrl: string | null
  photoStorageKey: string | null
  initials: string
  tier: 'core' | 'operations'
  links: {
    github?: string | null
    linkedin?: string | null
    x?: string | null
    website?: string | null
  }
  sortOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface FeedbackListResponse {
  items: FeedbackItem[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  counts: {
    open: number
    resolved: number
    dismissed: number
  }
}

export interface AuditLogItem {
  id: string
  action: string
  entityType: string
  entityId: string
  diffSummary: Record<string, unknown> | null
  ipAddress: string | null
  createdAt: string
  actor: {
    id: string
    name: string
    email: string
  } | null
}
