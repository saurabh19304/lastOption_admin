'use client'

import { useState } from 'react'
import { Download, FileJson, Upload, CheckCircle2, AlertTriangle } from 'lucide-react'
import { useToast } from '@/components/toast-provider'

const TEMPLATES = {
  subject: JSON.stringify(
    {
      kind: 'subject',
      subject: {
        slug: 'cs-703',
        code: 'CS-703',
        title: 'Software Engineering',
        branch: 'cse',
        sem: 'sem-7',
        credits: 4,
        schemeTheoryMarks: 70,
        schemeMidSemMarks: 20,
        papersChecked: 10,
        repeatRatePercent: 78,
        lastVerified: '2026-12-26',
        entitySummary:
          'CS-703 Software Engineering is an RGPV B.Tech CSE 7th-semester subject covering process models, SRS, cohesion/coupling, testing, and COCOMO.',
        unitWeightage: [
          { unit: 1, title: 'Process Models', marksAsked: 22, weightPercent: 20, mstTag: 'MST-1' },
          { unit: 2, title: 'Requirements & SRS', marksAsked: 20, weightPercent: 18, mstTag: 'MST-1' },
          { unit: 3, title: 'Design & Architecture', marksAsked: 24, weightPercent: 22, mstTag: 'MST-2' },
          { unit: 4, title: 'Testing & QA', marksAsked: 26, weightPercent: 24, mstTag: 'MST-2' },
          { unit: 5, title: 'Project Management', marksAsked: 18, weightPercent: 16, mstTag: 'End-Sem' },
        ],
        questions: [],
        pyqPapers: [],
        syllabus: [],
        revisionNotes: [],
      },
    },
    null,
    2,
  ),
  questions: JSON.stringify(
    {
      kind: 'questions',
      slug: 'cs-701',
      questions: [
        {
          id: 'cs701-imported-q1',
          unit: 3,
          marks: 7,
          askedCount: 7,
          estMinutes: 12,
          sessions: ['Dec 2024', 'Jun 2024'],
          questionText: 'Compare SLR(1), CLR(1), and LALR(1) parsers.',
          answerPoints: [
            'Power hierarchy: SLR < LALR < CLR.',
            'LALR merges CLR cores with identical LR(0) items.',
          ],
          diagrams: [],
        },
      ],
    },
    null,
    2,
  ),
  pyq: JSON.stringify(
    {
      kind: 'pyq',
      slug: 'cs-701',
      paper: {
        id: 'jun-2024',
        sessionLabel: 'Jun 2024',
        year: 2024,
        paperCode: 'CS-701 (GS)',
        pageImages: [{ pageNumber: 1, alt: 'CS-701 Jun 2024 page 1' }],
        solvedQuestions: [
          {
            id: 'cs701-jun24-q1a',
            qNo: 'Q1 (a)',
            unit: 1,
            marks: 7,
            questionText: 'Differentiate between Compiler and Interpreter.',
            solutionSteps: ['Tabulate translation unit, speed, and error reporting.'],
            diagrams: [],
          },
        ],
      },
    },
    null,
    2,
  ),
}

interface ImportResult {
  summary: {
    subjectsAdded: number
    subjectsUpdated: number
    questionsAdded: number
    diagramsAdded: number
    pyqsAdded: number
  }
  warnings: string[]
  committed: boolean
}

export default function BulkImportPage() {
  const { notify } = useToast()
  const [raw, setRaw] = useState(TEMPLATES.subject)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const runImport = async (dryRun: boolean) => {
    setError(null)
    setResult(null)
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      setError('Invalid JSON syntax.')
      return
    }
    setBusy(true)
    try {
      const res = await fetch(`/api/import?dryRun=${dryRun ? 'true' : 'false'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      })
      const data = (await res.json()) as ImportResult & { error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Validation failed.')
        return
      }
      setResult(data)
      notify(dryRun ? 'Dry run passed' : 'Import committed to catalog')
    } catch {
      setError('Network error.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
            AI PDF Pipeline Ready
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
            Bulk JSON Importer
          </h1>
        </div>

        <a
          href="/api/export"
          className="lo-elevated inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--lo-text)] hover:border-[var(--lo-accent-border)]"
        >
          <Download className="h-3.5 w-3.5" />
          Download Export JSON
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
          Load template:
        </span>
        {(
          [
            { key: 'subject', label: 'Full Subject' },
            { key: 'questions', label: 'Questions Batch' },
            { key: 'pyq', label: 'Solved PYQ Paper' },
          ] as const
        ).map((tpl) => (
          <button
            key={tpl.key}
            type="button"
            onClick={() => {
              setRaw(TEMPLATES[tpl.key])
              setResult(null)
              setError(null)
            }}
            className="lo-elevated rounded-lg px-2.5 py-1 font-mono text-[11px] text-[var(--lo-text)] hover:border-[var(--lo-accent-border)]"
          >
            {tpl.label}
          </button>
        ))}

        <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--lo-border-strong)] px-3 py-1 font-mono text-[11px] text-[var(--lo-muted)] hover:text-[var(--lo-text)]">
          <Upload className="h-3.5 w-3.5" />
          Load .json file
          <input
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              setRaw(await file.text())
              setResult(null)
              setError(null)
            }}
          />
        </label>
      </div>

      <div className="lo-card rounded-xl p-4">
        <div className="mb-2 flex items-center gap-2 font-mono text-[11px] text-[var(--lo-muted)]">
          <FileJson className="h-3.5 w-3.5 text-[var(--lo-accent)]" />
          JSON Payload
        </div>
        <textarea
          rows={18}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          spellCheck={false}
          className="lo-input w-full rounded-lg p-3 font-mono text-xs leading-relaxed"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => runImport(true)}
          className="lo-elevated rounded-lg px-4 py-2 text-xs font-semibold text-[var(--lo-text)] hover:border-[var(--lo-accent-border)] disabled:opacity-60"
        >
          Validate (Dry Run)
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => runImport(false)}
          className="rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-60"
          style={{ backgroundColor: 'var(--lo-accent)', color: '#100D0B' }}
        >
          Commit &amp; Save →
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border p-4 text-xs"
          style={{
            backgroundColor: 'var(--lo-coral-soft)',
            borderColor: 'var(--lo-coral)',
            color: 'var(--lo-coral)',
          }}
        >
          {error}
        </div>
      ) : null}

      {result ? (
        <div className="lo-card space-y-3 rounded-xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--lo-sage)]">
            <CheckCircle2 className="h-4 w-4" />
            {result.committed ? 'Committed to Catalog' : 'Dry Run Validated'}
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-xs sm:grid-cols-5">
            <span>+{result.summary.subjectsAdded} Subjects</span>
            <span>~{result.summary.subjectsUpdated} Updated</span>
            <span>+{result.summary.questionsAdded} Questions</span>
            <span>+{result.summary.diagramsAdded} Diagrams</span>
            <span>+{result.summary.pyqsAdded} PYQs</span>
          </div>
          {result.warnings.length > 0 ? (
            <div className="space-y-1 border-t border-[var(--lo-border)] pt-3">
              {result.warnings.map((w) => (
                <p
                  key={w}
                  className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--lo-coral)]"
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {w}
                </p>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
