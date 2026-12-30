'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, ArrowRight, CheckCircle2, FileJson, Loader2 } from 'lucide-react'
import { PermissionGate } from '@/components/permission-gate'
import { useToast } from '@/components/toast-provider'
import { ApiClientError, apiFetch } from '@/lib/api-client'
import type { ImportDryRunResponse } from '@/lib/api-types'

export default function BulkImportPage() {
  return (
    <PermissionGate anyOf={['import.run']}>
      <BulkImportInner />
    </PermissionGate>
  )
}

const SAMPLE_BUNDLE = {
  mode: 'upsert',
  subject: {
    slug: 'cs-704',
    code: 'CS-704',
    title: 'Software Engineering',
    canonicalBranchSlug: 'cse',
    canonicalSemester: 7,
    credits: 4,
    status: 'draft',
    papersChecked: 6,
    repeatRatePercent: 78,
    entitySummary:
      'CS-704 Software Engineering covers SDLC models, requirements engineering, software design, testing strategies, and project management.',
  },
  unitWeightages: [
    {
      unitNumber: 1,
      title: 'Process Models & Agile',
      marksAsked: 28,
      weightPercent: 25,
      repeatPercent: 84,
      estStudyMinutes: 40,
      mstTag: 'MST-1',
      syllabusTopics: ['Waterfall', 'Spiral', 'Scrum'],
      highRepeatTopics: ['Spiral vs Waterfall'],
    },
  ],
  questions: [
    {
      unitNumber: 1,
      marks: 14,
      askedCount: 5,
      estMinutes: 20,
      sessions: ['Dec 2024', 'Jun 2023'],
      questionText: 'Compare Waterfall, Prototyping, and Spiral SDLC models.',
      answerPoints: ['Waterfall is linear.', 'Spiral adds explicit risk analysis.'],
      hinglishPoints: ['Comparison table banana zaroori hai.'],
      diagrams: [],
    },
  ],
}

function BulkImportInner() {
  const { pushToast } = useToast()
  const [rawJson, setRawJson] = useState('')
  const [mode, setMode] = useState<'upsert' | 'replace_children'>('upsert')
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<ImportDryRunResponse | null>(null)

  async function runImport(dryRun: boolean) {
    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(rawJson) as Record<string, unknown>
      parsed.mode = mode
    } catch {
      pushToast('Invalid JSON syntax', 'error')
      return
    }

    setRunning(true)
    try {
      const res = await apiFetch<ImportDryRunResponse>(
        `/admin/import/subject?dryRun=${dryRun ? 'true' : 'false'}`,
        {
          method: 'POST',
          body: JSON.stringify(parsed),
        },
      )
      setResult(res)
      pushToast(
        dryRun ? 'Dry-run validation passed' : `Committed ${res.subjectSlug} to database`,
        'success',
      )
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Import failed', 'error')
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
            AI Parsing Pipeline
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
            Bulk JSON Subject Importer
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setRawJson(JSON.stringify(SAMPLE_BUNDLE, null, 2))}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--lo-border-strong)] px-3 text-xs text-[var(--lo-text)]"
        >
          <FileJson className="h-3.5 w-3.5" />
          Load Sample Bundle
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="lo-card space-y-3 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <label className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--lo-muted)]">
              Subject JSON Payload
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'upsert' | 'replace_children')}
              className="lo-input rounded-md px-2 py-1 font-mono text-[10.5px]"
            >
              <option value="upsert">upsert</option>
              <option value="replace_children">replace_children</option>
            </select>
          </div>
          <textarea
            rows={18}
            value={rawJson}
            onChange={(e) => {
              setRawJson(e.target.value)
              setResult(null)
            }}
            placeholder='Paste parsed subject JSON bundle (up to 5 MB)...'
            className="lo-input w-full rounded-lg p-3 font-mono text-xs leading-relaxed"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={running || !rawJson.trim()}
              onClick={() => runImport(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--lo-accent-border)] bg-[var(--lo-accent-soft)] px-4 text-xs font-semibold text-[var(--lo-accent)] disabled:opacity-50"
            >
              {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Validate (Dry Run)
            </button>
            <button
              type="button"
              disabled={running || !result?.valid}
              onClick={() => runImport(false)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-4 text-xs font-semibold text-[#100D0B] disabled:opacity-40"
            >
              Commit to Database
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="lo-card space-y-4 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[var(--lo-text)]">Validation Summary</h2>
          {!result ? (
            <p className="py-12 text-center text-xs text-[var(--lo-muted)]">
              Run a dry-run validation to inspect parsed counts and SEO/GEO warnings before writing.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--lo-sage)]">
                <CheckCircle2 className="h-4 w-4" />
                {result.committed
                  ? `Committed ${result.subjectSlug} atomically`
                  : `Dry run valid for ${result.subjectSlug}`}
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                {Object.entries(result.summary).map(([key, count]) => (
                  <div
                    key={key}
                    className="flex justify-between rounded-lg border border-[var(--lo-border)] px-3 py-2"
                  >
                    <span className="text-[var(--lo-muted)]">{key}</span>
                    <span className="tabular-nums text-[var(--lo-text)]">{count}</span>
                  </div>
                ))}
              </div>

              {result.warnings.length > 0 ? (
                <div className="space-y-1.5 rounded-xl border border-[var(--lo-coral)]/30 bg-[var(--lo-coral-soft)] p-3.5">
                  <p className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase text-[var(--lo-coral)]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    SEO / GEO Warnings ({result.warnings.length})
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--lo-text)]">
                    {result.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {result.committed ? (
                <Link
                  href={`/subjects/${result.subjectSlug}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-4 text-xs font-semibold text-[#100D0B]"
                >
                  Open {result.subjectSlug} in Studio
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
