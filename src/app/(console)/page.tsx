import Link from 'next/link'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  FileText,
  Image as ImageIcon,
  MessageSquareWarning,
  Sparkles,
} from 'lucide-react'
import { getDashboardStats } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default async function OverviewPage() {
  const stats = await getDashboardStats()

  const kpis = [
    { label: 'Subjects Indexed', value: stats.totalSubjects, icon: BookOpen },
    { label: 'Important Questions', value: stats.totalQuestions, icon: Sparkles },
    { label: 'Diagrams Attached', value: stats.totalDiagrams, icon: ImageIcon },
    { label: 'Solved PYQ Papers', value: stats.totalPyqs, icon: FileText },
    {
      label: 'Open Reports',
      value: stats.openFeedback,
      icon: MessageSquareWarning,
      accent: stats.openFeedback > 0 ? 'coral' : 'sage',
    },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
            RGPV Operations Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)] sm:text-3xl">
            Catalog &amp; SEO Readiness
          </h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/import"
            className="lo-elevated inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--lo-text)] hover:border-[var(--lo-accent-border)]"
          >
            Bulk JSON Import
          </Link>
          <Link
            href="/subjects"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--lo-accent)', color: '#100D0B' }}
          >
            Manage Subjects
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          const color =
            kpi.accent === 'coral'
              ? 'var(--lo-coral)'
              : kpi.accent === 'sage'
                ? 'var(--lo-sage)'
                : 'var(--lo-accent)'
          return (
            <div key={kpi.label} className="lo-card rounded-xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--lo-muted)]">
                  {kpi.label}
                </span>
                <Icon className="h-3.5 w-3.5 shrink-0" style={{ color }} />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--lo-text)]">
                {kpi.value}
              </p>
            </div>
          )
        })}
      </div>

      {/* All 9 RGPV Branches + 1st Year Coverage Grid */}
      <section className="space-y-3">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--lo-muted)]">
          All 9 RGPV Branches + 1st Year Coverage
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {stats.branchCoverage.map((branch) => {
            const pct = Math.min(100, Math.round((branch.pyqs / 6) * 100))
            return (
              <Link
                key={branch.id}
                href={`/subjects?branch=${branch.id}`}
                className="lo-card group rounded-xl p-4 transition-colors hover:border-[var(--lo-accent-border)]"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded bg-[var(--lo-accent-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--lo-accent)]">
                    {branch.shortLabel}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--lo-muted)]">
                    {branch.subjects} subj
                  </span>
                </div>
                <p className="mt-2.5 truncate text-xs font-medium text-[var(--lo-text)]">
                  {branch.label}
                </p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--lo-border)]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(branch.subjects > 0 ? 12 : 0, pct)}%`,
                      backgroundColor:
                        branch.subjects > 0
                          ? 'var(--lo-accent)'
                          : 'var(--lo-border-strong)',
                    }}
                  />
                </div>
                <p className="mt-1.5 font-mono text-[10px] text-[var(--lo-muted)]">
                  {branch.pyqs} solved PYQs
                </p>
              </Link>
            )
          })}
        </div>
      </section>

      {/* SEO / GEO Readiness Queue */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--lo-muted)]">
            SEO / GEO Readiness Queue
          </h2>
          <span className="font-mono text-[11px] text-[var(--lo-muted)]">
            {stats.seoReadinessQueue.length} flagged
          </span>
        </div>

        {stats.seoReadinessQueue.length === 0 ? (
          <div className="lo-card rounded-xl p-6 text-center text-xs text-[var(--lo-sage)]">
            Every indexed subject meets summary, diagram, PYQ, and freshness targets.
          </div>
        ) : (
          <div className="lo-card divide-y divide-[var(--lo-border)] overflow-hidden rounded-xl">
            {stats.seoReadinessQueue.map((item) => (
              <div
                key={item.slug}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--lo-coral)]" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--lo-text)]">
                      <span className="mr-2 font-mono text-xs text-[var(--lo-accent)]">
                        {item.code}
                      </span>
                      {item.title}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {item.issues.map((issue) => (
                        <span
                          key={issue}
                          className="rounded px-1.5 py-0.5 font-mono text-[10px]"
                          style={{
                            backgroundColor: 'var(--lo-coral-soft)',
                            color: 'var(--lo-coral)',
                          }}
                        >
                          {issue}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <Link
                  href={`/subjects/${item.slug}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--lo-accent-border)] bg-[var(--lo-accent-soft)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--lo-accent)] hover:opacity-85"
                >
                  Fix
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
