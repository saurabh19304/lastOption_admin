'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, RefreshCw } from 'lucide-react'
import { useAdminUser } from '@/components/admin-user-provider'
import { PermissionGate } from '@/components/permission-gate'
import { useToast } from '@/components/toast-provider'
import { ApiClientError, apiFetch } from '@/lib/api-client'
import type { AdminSessionItem, AuditLogItem } from '@/lib/api-types'
import { hasPermission } from '@/lib/permissions'

export default function OpsAndSessionsPage() {
  return (
    <PermissionGate anyOf={['ops.audit', 'ops.revalidate']}>
      <OpsAndSessionsInner />
    </PermissionGate>
  )
}

function OpsAndSessionsInner() {
  const user = useAdminUser()
  const canAudit = hasPermission(user, 'ops.audit')
  const canRevalidate = hasPermission(user, 'ops.revalidate')
  const router = useRouter()
  const { pushToast } = useToast()

  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([])
  const [sessions, setSessions] = useState<AdminSessionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [revalStatus, setRevalStatus] = useState<string | null>(null)
  const [customTag, setCustomTag] = useState('')
  const [clearCache, setClearCache] = useState(true)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [auditRes, sessRes] = await Promise.all([
        canAudit
          ? apiFetch<{ items: AuditLogItem[] }>('/admin/ops/audit-logs?limit=30')
          : Promise.resolve({ items: [] as AuditLogItem[] }),
        apiFetch<{ sessions: AdminSessionItem[] }>('/auth/sessions'),
      ])
      setAuditLogs(auditRes.items)
      setSessions(sessRes.sessions)
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to load ops data', 'error')
    } finally {
      setLoading(false)
    }
  }, [canAudit, pushToast])

  useEffect(() => {
    void loadData()
  }, [loadData])

  async function triggerRevalidate(tags: string[]) {
    try {
      const res = await apiFetch<{
        ok: boolean
        cacheCleared: boolean
        revalidation: { sent: boolean; skipped?: boolean; statusCode?: number }
      }>('/admin/ops/revalidate', {
        method: 'POST',
        body: JSON.stringify({ tags, paths: ['/'], clearCatalogCache: clearCache }),
      })
      setRevalStatus(JSON.stringify(res))
      pushToast('Revalidation triggered', 'success')
      void loadData()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Revalidate failed', 'error')
    }
  }

  async function revokeSession(sessionId: string, isCurrent: boolean) {
    try {
      await apiFetch(`/auth/sessions/${sessionId}`, { method: 'DELETE' })
      pushToast('Session revoked', 'success')
      if (isCurrent) {
        router.push('/login')
        return
      }
      void loadData()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Revoke failed', 'error')
    }
  }

  async function logoutAll() {
    try {
      await apiFetch('/auth/logout-all', { method: 'POST' })
      pushToast('All sessions revoked', 'success')
      router.push('/login')
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed', 'error')
    }
  }

  if (loading) {
    return (
      <div className="py-12 text-center text-xs text-[var(--lo-muted)]">
        <Loader2 className="mx-auto mb-2 h-4 w-4 animate-spin" />
        Loading ops & sessions...
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
          System Operations
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
          Ops, Audit Logs & Sessions
        </h1>
      </div>

      {/* Manual Revalidation Card */}
      {canRevalidate ? (
        <section className="lo-card space-y-4 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--lo-text)]">
                Frontend Cache & ISR Revalidation
              </h2>
              <p className="text-xs text-[var(--lo-muted)]">
                Purges Redis keys and sends an HMAC-signed POST /api/revalidate webhook.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--lo-muted)]">
              <input
                type="checkbox"
                checked={clearCache}
                onChange={(e) => setClearCache(e.target.checked)}
              />
              Clear Redis catalog cache
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => triggerRevalidate(['catalog'])}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Revalidate All Catalog
            </button>
            <button
              type="button"
              onClick={() => triggerRevalidate(['listings'])}
              className="h-8 rounded-lg border border-[var(--lo-border-strong)] px-3 text-xs"
            >
              Revalidate Listings
            </button>
            <button
              type="button"
              onClick={() => triggerRevalidate(['timetable'])}
              className="h-8 rounded-lg border border-[var(--lo-border-strong)] px-3 text-xs"
            >
              Revalidate Timetable
            </button>
            <input
              value={customTag}
              onChange={(e) => setCustomTag(e.target.value)}
              placeholder="Custom tag (e.g. subject:cs-701)"
              className="lo-input h-8 rounded-lg px-2.5 font-mono text-xs"
            />
            <button
              type="button"
              disabled={!customTag.trim()}
              onClick={() => triggerRevalidate([customTag.trim()])}
              className="h-8 rounded-lg border border-[var(--lo-border-strong)] px-3 text-xs disabled:opacity-40"
            >
              Purge Tag
            </button>
          </div>
          {revalStatus ? (
            <pre className="overflow-x-auto rounded-lg border border-[var(--lo-border)] bg-[var(--lo-elevated)] p-3 font-mono text-[11px] text-[var(--lo-sage)]">
              {revalStatus}
            </pre>
          ) : null}
        </section>
      ) : null}

      {/* Active Sessions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--lo-text)]">Active Sessions</h2>
          <button
            type="button"
            onClick={logoutAll}
            className="rounded-lg border border-[var(--lo-coral)]/40 px-3 py-1 text-xs text-[var(--lo-coral)] hover:bg-[var(--lo-coral-soft)]"
          >
            Sign Out Everywhere
          </button>
        </div>
        <div className="lo-card divide-y divide-[var(--lo-border)] rounded-xl">
          {sessions.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-mono text-xs">
                  <span className="text-[var(--lo-text)]">{s.ipAddress || 'unknown IP'}</span>
                  {s.isCurrent ? (
                    <span className="rounded bg-[var(--lo-sage-soft)] px-1.5 py-0.5 text-[10px] text-[var(--lo-sage)]">
                      Current
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 truncate text-xs text-[var(--lo-muted)]">
                  {s.userAgent || 'Unknown browser'} · Expires{' '}
                  {new Date(s.expiresAt).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => revokeSession(s.id, s.isCurrent)}
                className="text-xs text-[var(--lo-coral)]"
              >
                Revoke
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Audit Log Ledger */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--lo-text)]">Audit Log Ledger</h2>
        <div className="lo-card overflow-x-auto rounded-xl">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[var(--lo-border)] font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Entity</th>
                <th className="px-4 py-3 font-medium">Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lo-border)]">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[var(--lo-elevated)]">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[10.5px] text-[var(--lo-muted)]">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-[var(--lo-text)]">
                    {log.actor ? log.actor.name : 'system'}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[var(--lo-accent)]">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 font-mono text-[10.5px] text-[var(--lo-muted)]">
                    {log.entityType}:{log.entityId.slice(0, 8)}
                  </td>
                  <td className="max-w-[260px] truncate px-4 py-3 font-mono text-[10.5px] text-[var(--lo-muted)]">
                    {log.diffSummary ? JSON.stringify(log.diffSummary) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
