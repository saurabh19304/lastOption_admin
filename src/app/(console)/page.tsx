import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { PrecisionTickMeter } from '@/components/precision-tick-meter'
import type { OpsOverviewResponse } from '@/lib/api-types'
import { requireServerPermission, serverApiFetch } from '@/lib/server-auth'

export default async function OverviewPage() {
  await requireServerPermission(['overview.view'])
  const overview = await serverApiFetch<OpsOverviewResponse>('/admin/ops/overview')

  if (!overview) {
    return (
      <div className="lo-card rounded-2xl p-8 text-center">
        <h1 className="text-lg font-semibold text-[var(--lo-text)]">
          Could not load overview from backend
        </h1>
        <p className="mt-2 text-sm text-[var(--lo-muted)]">
          Verify <code className="font-mono">lastOption_backend</code> is running at{' '}
          <code className="font-mono">
            {process.env.BACKEND_API_URL || 'http://localhost:4000'}
          </code>
          .
        </p>
      </div>
    )
  }

  const { kpis, branchCoverage, readinessQueue } = overview

  const kpiCells = [
    {
      label: 'Published / Draft',
      value: `${kpis.publishedSubjects} / ${kpis.draftSubjects}`,
      sub: `${kpis.totalSubjects} total subjects`,
    },
    { label: 'Important Qs', value: String(kpis.totalQuestions), sub: 'repeat-ranked' },
    { label: 'Diagrams', value: String(kpis.totalDiagrams), sub: 'vector & R2 assets' },
    { label: 'Published PYQs', value: String(kpis.publishedPyqPapers), sub: 'solved papers' },
    {
      label: 'Open Feedback',
      value: String(kpis.openFeedbackCount),
      sub: 'awaiting triage',
      alert: kpis.openFeedbackCount > 0,
    },
    { label: 'Pending Media', value: String(kpis.pendingMediaCount), sub: 'unattached uploads' },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
            Live Operations
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)] sm:text-3xl">
            Overview
          </h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/subjects"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3.5 text-xs font-semibold text-[#100D0B] transition-opacity hover:opacity-90"
          >
            Manage Subjects
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/import"
            className="inline-flex h-9 items-center rounded-lg border border-[var(--lo-border-strong)] bg-[var(--lo-elevated)] px-3.5 text-xs font-medium text-[var(--lo-text)] transition-colors hover:border-[var(--lo-accent-border)]"
          >
            Bulk JSON Import
          </Link>
        </div>
      </div>

      {/* Unified Hairline KPI Ledger Strip */}
      <section
        aria-label="Key metrics"
        className="lo-card grid grid-cols-2 divide-x divide-y divide-[var(--lo-border)] overflow-hidden rounded-xl sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0"
      >
        {kpiCells.map((cell) => (
          <div key={cell.label} className="px-4 py-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--lo-muted)]">
              {cell.label}
            </p>
            <p
              className={`mt-1.5 text-2xl font-bold tabular-nums tracking-tight ${
                cell.alert ? 'text-[var(--lo-coral)]' : 'text-[var(--lo-text)]'
              }`}
            >
              {cell.value}
            </p>
            <p className="mt-0.5 font-mono text-[10.5px] text-[var(--lo-muted)]">{cell.sub}</p>
          </div>
        ))}
      </section>

      {/* 10-Branch Coverage Ledger */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-semibold text-[var(--lo-text)]">10-Branch Coverage Ledger</h2>
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--lo-muted)]">
            RGPV Canonical Scope
          </span>
        </div>

        <div className="lo-card overflow-x-auto rounded-xl">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-[var(--lo-border)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--lo-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Branch</th>
                <th className="px-4 py-3 font-medium">Published</th>
                <th className="px-4 py-3 font-medium">Draft</th>
                <th className="px-4 py-3 font-medium">PYQ Covered</th>
                <th className="px-4 py-3 text-right font-medium">PYQ Ratio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lo-border)]">
              {branchCoverage.map((branch) => {
                const total = branch.publishedSubjects + branch.draftSubjects
                const ratio = total > 0 ? Math.round((branch.pyqCoveredSubjects / total) * 100) : 0
                return (
                  <tr
                    key={branch.slug}
                    className="transition-colors hover:bg-[var(--lo-elevated)]"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/subjects?branch=${branch.slug}`}
                        className="flex items-baseline gap-3"
                      >
                        <span className="w-12 font-mono text-[11px] font-semibold text-[var(--lo-accent)]">
                          {branch.code}
                        </span>
                        <span className="font-medium text-[var(--lo-text)]">{branch.name}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--lo-sage)]">
                      {branch.publishedSubjects}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--lo-muted)]">
                      {branch.draftSubjects}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--lo-text)]">
                      {branch.pyqCoveredSubjects}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <PrecisionTickMeter value={ratio} label="PYQ coverage" />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* SEO / GEO Readiness Queue */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-semibold text-[var(--lo-text)]">SEO / GEO Readiness Queue</h2>
          <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--lo-muted)]">
            {readinessQueue.length} flagged
          </span>
        </div>

        <div className="lo-card overflow-hidden rounded-xl divide-y divide-[var(--lo-border)]">
          {readinessQueue.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-[var(--lo-muted)]">
              Every indexed subject passes SEO/GEO readiness checks.
            </p>
          ) : (
            readinessQueue.map((item) => (
              <div
                key={item.slug}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[var(--lo-elevated)]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[var(--lo-accent)]">
                      {item.code}
                    </span>
                    <span className="truncate text-sm font-medium text-[var(--lo-text)]">
                      {item.title}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                      {item.status}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {item.issues.map((issue) => (
                      <span
                        key={issue}
                        className="rounded bg-[var(--lo-coral-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--lo-coral)]"
                      >
                        {issue.replaceAll('_', ' ')}
                      </span>
                    ))}
                  </div>
                </div>
                <Link
                  href={`/subjects/${item.slug}`}
                  className="inline-flex items-center gap-1 font-mono text-xs text-[var(--lo-accent)] hover:opacity-80"
                >
                  Fix
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
