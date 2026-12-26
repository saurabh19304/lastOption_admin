import { z } from 'zod'

export const BRANCH_IDS = [
  'first-year',
  'cse',
  'it',
  'aiml',
  'ad',
  'cy',
  'ece',
  'ex',
  'me',
  'ce',
] as const

export const BranchIdSchema = z.enum(BRANCH_IDS)
export type BranchId = z.infer<typeof BranchIdSchema>

export interface BranchMeta {
  id: BranchId
  label: string
  shortLabel: string
  semesters: SemesterId[]
}

export const SEMESTER_IDS = [
  'sem-1',
  'sem-2',
  'sem-3',
  'sem-4',
  'sem-5',
  'sem-6',
  'sem-7',
  'sem-8',
] as const

export const SemesterIdSchema = z.enum(SEMESTER_IDS)
export type SemesterId = z.infer<typeof SemesterIdSchema>

export const BRANCHES: readonly BranchMeta[] = [
  { id: 'first-year', label: '1st Year (Common)', shortLabel: '1st Yr', semesters: ['sem-1', 'sem-2'] },
  { id: 'cse', label: 'Computer Science (CSE)', shortLabel: 'CSE', semesters: ['sem-3', 'sem-4', 'sem-5', 'sem-6', 'sem-7', 'sem-8'] },
  { id: 'it', label: 'Information Tech (IT)', shortLabel: 'IT', semesters: ['sem-3', 'sem-4', 'sem-5', 'sem-6', 'sem-7', 'sem-8'] },
  { id: 'aiml', label: 'AI & Machine Learning (AIML)', shortLabel: 'AIML', semesters: ['sem-3', 'sem-4', 'sem-5', 'sem-6', 'sem-7', 'sem-8'] },
  { id: 'ad', label: 'AI & Data Science (AD)', shortLabel: 'AD', semesters: ['sem-3', 'sem-4', 'sem-5', 'sem-6', 'sem-7', 'sem-8'] },
  { id: 'cy', label: 'Cyber Security (CY)', shortLabel: 'CY', semesters: ['sem-3', 'sem-4', 'sem-5', 'sem-6', 'sem-7', 'sem-8'] },
  { id: 'ece', label: 'Electronics & Comm. (ECE)', shortLabel: 'ECE', semesters: ['sem-3', 'sem-4', 'sem-5', 'sem-6', 'sem-7', 'sem-8'] },
  { id: 'ex', label: 'Electrical & Electronics (EX)', shortLabel: 'EX', semesters: ['sem-3', 'sem-4', 'sem-5', 'sem-6', 'sem-7', 'sem-8'] },
  { id: 'me', label: 'Mechanical (ME)', shortLabel: 'ME', semesters: ['sem-3', 'sem-4', 'sem-5', 'sem-6', 'sem-7', 'sem-8'] },
  { id: 'ce', label: 'Civil (CE)', shortLabel: 'CE', semesters: ['sem-3', 'sem-4', 'sem-5', 'sem-6', 'sem-7', 'sem-8'] },
]

export const SEMESTER_LABELS: Record<SemesterId, string> = {
  'sem-1': 'Sem 1 (Group A)',
  'sem-2': 'Sem 2 (Group B)',
  'sem-3': 'Sem 3',
  'sem-4': 'Sem 4',
  'sem-5': 'Sem 5',
  'sem-6': 'Sem 6',
  'sem-7': 'Sem 7',
  'sem-8': 'Sem 8',
}

export const UnitNumberSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
])

export const DiagramRenderModeSchema = z.enum([
  'line-art',
  'framed-paper',
  'themed-svg',
])

export const DiagramAssetSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  caption: z.string().min(1),
  alt: z.string().min(1),
  src: z.string().optional(),
  svgMarkup: z.string().optional(),
  renderMode: DiagramRenderModeSchema,
  aspectRatio: z.string().optional(),
})
export type DiagramAsset = z.infer<typeof DiagramAssetSchema>

export const UnitWeightageSchema = z.object({
  unit: UnitNumberSchema,
  title: z.string().min(1),
  marksAsked: z.number().min(0),
  weightPercent: z.number().min(0).max(100),
  mstTag: z.enum(['MST-1', 'MST-2', 'End-Sem']).optional(),
})
export type UnitWeightage = z.infer<typeof UnitWeightageSchema>

export const SubjectQuestionSchema = z.object({
  id: z.string().min(1),
  unit: UnitNumberSchema,
  marks: z.union([z.literal(7), z.literal(14)]),
  askedCount: z.number().int().min(1),
  estMinutes: z.number().int().min(1),
  sessions: z.array(z.string()).default([]),
  questionText: z.string().min(1),
  answerPoints: z.array(z.string()).default([]),
  examFormulaOrKey: z.string().optional(),
  diagrams: z.array(DiagramAssetSchema).default([]),
})
export type SubjectQuestion = z.infer<typeof SubjectQuestionSchema>

export const PyqPageImageSchema = z.object({
  pageNumber: z.number().int().min(1),
  src: z.string().optional(),
  alt: z.string().min(1),
  caption: z.string().optional(),
})
export type PyqPageImage = z.infer<typeof PyqPageImageSchema>

export const PyqSolvedItemSchema = z.object({
  id: z.string().min(1),
  qNo: z.string().min(1),
  unit: UnitNumberSchema,
  marks: z.number().int().min(1),
  questionText: z.string().min(1),
  solutionSteps: z.array(z.string()).default([]),
  examTip: z.string().optional(),
  diagrams: z.array(DiagramAssetSchema).default([]),
})
export type PyqSolvedItem = z.infer<typeof PyqSolvedItemSchema>

export const PyqPaperRecordSchema = z.object({
  id: z.string().min(1),
  sessionLabel: z.string().min(1),
  year: z.number().int().min(2000).max(2100),
  paperCode: z.string().min(1),
  pdfUrl: z.string().optional(),
  pageImages: z.array(PyqPageImageSchema).default([]),
  solvedQuestions: z.array(PyqSolvedItemSchema).default([]),
})
export type PyqPaperRecord = z.infer<typeof PyqPaperRecordSchema>

export const SyllabusUnitSchema = z.object({
  unit: UnitNumberSchema,
  title: z.string().min(1),
  topics: z.array(z.string()).default([]),
  highRepeatTopics: z.array(z.string()).default([]),
})
export type SyllabusUnit = z.infer<typeof SyllabusUnitSchema>

export const RevisionBlockSchema = z.object({
  id: z.string().min(1),
  unit: UnitNumberSchema,
  heading: z.string().min(1),
  bullets: z.array(z.string()).default([]),
  formulas: z.array(z.string()).optional(),
})
export type RevisionBlock = z.infer<typeof RevisionBlockSchema>

export const SubjectRecordSchema = z.object({
  slug: z.string().min(1),
  code: z.string().min(1),
  title: z.string().min(1),
  branch: BranchIdSchema,
  sem: SemesterIdSchema,
  credits: z.number().min(0).max(12).default(4),
  schemeTheoryMarks: z.number().min(0).default(70),
  schemeMidSemMarks: z.number().min(0).default(20),
  papersChecked: z.number().int().min(0).default(0),
  repeatRatePercent: z.number().min(0).max(100).default(0),
  lastVerified: z.string().min(1),
  entitySummary: z.string().default(''),
  unitWeightage: z.array(UnitWeightageSchema).default([]),
  questions: z.array(SubjectQuestionSchema).default([]),
  pyqPapers: z.array(PyqPaperRecordSchema).default([]),
  syllabus: z.array(SyllabusUnitSchema).default([]),
  revisionNotes: z.array(RevisionBlockSchema).default([]),
})
export type SubjectRecord = z.infer<typeof SubjectRecordSchema>

export const FeedbackCategorySchema = z.enum([
  'wrong-answer',
  'missing-pyq',
  'bug',
  'feature',
])
export type FeedbackCategory = z.infer<typeof FeedbackCategorySchema>

export const FeedbackStatusSchema = z.enum(['open', 'resolved', 'dismissed'])
export type FeedbackStatus = z.infer<typeof FeedbackStatusSchema>

export const FeedbackItemSchema = z.object({
  id: z.string().min(1),
  createdAt: z.string().min(1),
  category: FeedbackCategorySchema,
  status: FeedbackStatusSchema,
  subjectCode: z.string().optional(),
  branch: BranchIdSchema.optional(),
  sem: SemesterIdSchema.optional(),
  message: z.string().min(1),
  reporterEmail: z.string().optional(),
})
export type FeedbackItem = z.infer<typeof FeedbackItemSchema>

export const BulkImportPayloadSchema = z.union([
  z.object({
    kind: z.literal('subject'),
    subject: SubjectRecordSchema,
  }),
  z.object({
    kind: z.literal('questions'),
    slug: z.string().min(1),
    questions: z.array(SubjectQuestionSchema).min(1),
  }),
  z.object({
    kind: z.literal('pyq'),
    slug: z.string().min(1),
    paper: PyqPaperRecordSchema,
  }),
  SubjectRecordSchema,
])
export type BulkImportPayload = z.infer<typeof BulkImportPayloadSchema>

export function slugifySubjectCode(code: string): string {
  return code
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
