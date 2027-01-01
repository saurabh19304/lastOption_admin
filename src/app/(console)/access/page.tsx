'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Copy, KeyRound, Loader2, Plus, ShieldCheck, Trash2, X } from 'lucide-react'
import { useAdminUser } from '@/components/admin-user-provider'
import { PermissionGate } from '@/components/permission-gate'
import { useToast } from '@/components/toast-provider'
import { ApiClientError, apiFetch } from '@/lib/api-client'
import type {
  AccessAccountUser,
  AccessCatalogResponse,
  AdminPermission,
  AdminRole,
  CreateAccessUserResponse,
  PermissionCatalogItem,
} from '@/lib/api-types'

const ROLE_OPTIONS: Array<{ value: AdminRole; label: string }> = [
  { value: 'manager', label: 'Manager' },
  { value: 'developer', label: 'Developer' },
  { value: 'editor', label: 'Editor' },
]

interface CredentialReveal {
  title: string
  email: string
  password: string
}

export default function AccessPage() {
  return (
    <PermissionGate anyOf={['access.manage']} founderOnly>
      <AccessManagerInner />
    </PermissionGate>
  )
}

function AccessManagerInner() {
  const currentUser = useAdminUser()
  const { pushToast } = useToast()

  const [catalog, setCatalog] = useState<AccessCatalogResponse | null>(null)
  const [users, setUsers] = useState<AccessAccountUser[]>([])
  const [loading, setLoading] = useState(true)

  // Drawer state ('create' | AccessAccountUser | null)
  const [drawerMode, setDrawerMode] = useState<'create' | AccessAccountUser | null>(null)
  const [formName, setFormName] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formRole, setFormRole] = useState<AdminRole>('developer')
  const [formPerms, setFormPerms] = useState<AdminPermission[]>([])
  const [formTeamSlug, setFormTeamSlug] = useState('')
  const [formIsActive, setFormIsActive] = useState(true)
  const [customPassword, setCustomPassword] = useState('')
  const [useCustomPassword, setUseCustomPassword] = useState(false)
  const [saving, setSaving] = useState(false)

  // One-time credential reveal modal
  const [reveal, setReveal] = useState<CredentialReveal | null>(null)
  const [copied, setCopied] = useState(false)

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [catRes, usersRes] = await Promise.all([
        apiFetch<AccessCatalogResponse>('/admin/access/catalog'),
        apiFetch<{ users: AccessAccountUser[] }>('/admin/access/users'),
      ])
      setCatalog(catRes)
      setUsers(usersRes.users)
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to load access settings', 'error')
    } finally {
      setLoading(false)
    }
  }, [pushToast])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const groupedCatalog = useMemo(() => {
    const groups = new Map<string, PermissionCatalogItem[]>()
    for (const item of catalog?.permissions ?? []) {
      if (item.key === 'access.manage') continue
      const list = groups.get(item.group) ?? []
      list.push(item)
      groups.set(item.group, list)
    }
    return Array.from(groups.entries())
  }, [catalog])

  const teamMembersBySlug = useMemo(() => {
    const map = new Map<string, NonNullable<AccessCatalogResponse['teamMembers']>[number]>()
    for (const m of catalog?.teamMembers ?? []) {
      map.set(m.slug, m)
    }
    return map
  }, [catalog])

  const activeFounderCount = useMemo(
    () => users.filter((u) => u.role === 'founder' && u.isActive).length,
    [users],
  )

  function openCreateDrawer() {
    setDrawerMode('create')
    setFormName('')
    setFormEmail('')
    setFormRole('developer')
    setFormPerms(catalog?.rolePresets.developer ?? [])
    setFormTeamSlug('')
    setFormIsActive(true)
    setCustomPassword('')
    setUseCustomPassword(false)
  }

  function openEditDrawer(target: AccessAccountUser) {
    setDrawerMode(target)
    setFormName(target.name)
    setFormEmail(target.email)
    setFormRole(target.role)
    setFormPerms(target.permissions)
    setFormTeamSlug(target.teamMemberSlug ?? '')
    setFormIsActive(target.isActive)
    setCustomPassword('')
    setUseCustomPassword(false)
  }

  function applyRolePreset(nextRole: AdminRole) {
    setFormRole(nextRole)
    const preset = catalog?.rolePresets[nextRole]
    if (preset) {
      setFormPerms([...preset])
    }
  }

  function togglePermission(key: AdminPermission) {
    setFormPerms((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    )
  }

  async function handleSubmitDrawer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    try {
      if (drawerMode === 'create') {
        const res = await apiFetch<CreateAccessUserResponse>('/admin/access/users', {
          method: 'POST',
          body: JSON.stringify({
            name: formName.trim(),
            email: formEmail.trim().toLowerCase(),
            role: formRole,
            permissions: formPerms,
            teamMemberSlug: formTeamSlug || null,
            ...(useCustomPassword && customPassword.trim()
              ? { password: customPassword.trim() }
              : {}),
          }),
        })
        setDrawerMode(null)
        setReveal({
          title: `Account created for ${res.user.name}`,
          email: res.user.email,
          password: res.initialPassword,
        })
        setCopied(false)
        await loadAll()
      } else if (drawerMode) {
        await apiFetch(`/admin/access/users/${drawerMode.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: formName.trim(),
            email: formEmail.trim().toLowerCase(),
            role: formRole,
            permissions: formPerms,
            teamMemberSlug: formTeamSlug || null,
            isActive: formIsActive,
          }),
        })
        setDrawerMode(null)
        pushToast('Access updated', 'success')
        await loadAll()
      }
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleResetPassword(target: AccessAccountUser) {
    try {
      const res = await apiFetch<{ ok: true; temporaryPassword: string }>(
        `/admin/access/users/${target.id}/reset-password`,
        { method: 'POST', body: JSON.stringify({}) },
      )
      setReveal({
        title: `Password reset for ${target.name}`,
        email: target.email,
        password: res.temporaryPassword,
      })
      setCopied(false)
      await loadAll()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Reset failed', 'error')
    }
  }

  async function handleToggleStatus(target: AccessAccountUser) {
    try {
      await apiFetch(`/admin/access/users/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !target.isActive }),
      })
      pushToast(target.isActive ? 'Account suspended' : 'Account activated', 'success')
      await loadAll()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Update failed', 'error')
    }
  }

  async function handleDelete(target: AccessAccountUser) {
    try {
      await apiFetch(`/admin/access/users/${target.id}`, { method: 'DELETE' })
      pushToast(`Removed ${target.name}`, 'success')
      await loadAll()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Delete failed', 'error')
    }
  }

  async function copyCredentials() {
    if (!reveal) return
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    const text = `LastOption Console\nURL: ${origin}/login\nEmail: ${reveal.email}\nTemporary Password: ${reveal.password}`
    await navigator.clipboard.writeText(text)
    setCopied(true)
    pushToast('Credentials copied', 'success')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
            Access Control
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
            Access &amp; Credentials
          </h1>
          <p className="mt-1 text-xs text-[var(--lo-muted)]">
            Create console logins, rotate temporary passwords, and control exact feature visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateDrawer}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3.5 text-xs font-semibold text-[#100D0B]"
        >
          <Plus className="h-3.5 w-3.5" />
          Create Account
        </button>
      </div>

      {/* Accounts Ledger */}
      <div className="lo-card overflow-x-auto rounded-xl">
        {loading ? (
          <div className="flex items-center justify-center p-12 text-xs text-[var(--lo-muted)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading accounts...
          </div>
        ) : (
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[var(--lo-border)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--lo-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Member</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Features</th>
                <th className="px-4 py-3 font-medium">Sessions</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lo-border)]">
              {users.map((acct) => {
                const isSelf = acct.id === currentUser.id
                const isLastFounder = acct.role === 'founder' && acct.isActive && activeFounderCount <= 1
                const linkedMember = acct.teamMemberSlug
                  ? teamMembersBySlug.get(acct.teamMemberSlug)
                  : undefined
                return (
                  <tr key={acct.id} className="transition-colors hover:bg-[var(--lo-elevated)]/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {linkedMember?.photoUrl ? (
                          <img
                            src={linkedMember.photoUrl}
                            alt={linkedMember.name}
                            className="h-8 w-8 rounded-full border border-[var(--lo-border)] object-cover"
                          />
                        ) : linkedMember ? (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--lo-border)] bg-[var(--lo-elevated)] font-mono text-[10px] font-semibold text-[var(--lo-muted)]">
                            {linkedMember.initials}
                          </div>
                        ) : null}
                        <div>
                          <p className="font-medium text-[var(--lo-text)]">
                            {acct.name}{' '}
                            {isSelf ? (
                              <span className="ml-1 font-mono text-[10px] text-[var(--lo-accent)]">
                                (you)
                              </span>
                            ) : null}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--lo-muted)]">
                            {acct.email}
                            {linkedMember ? ` · ${linkedMember.name}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs uppercase text-[var(--lo-text)]">
                      {acct.role}
                    </td>
                    <td
                      className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--lo-muted)]"
                      title={acct.permissions.join(', ')}
                    >
                      {acct.role === 'founder' ? 'All features' : `${acct.permissions.length} granted`}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--lo-muted)]">
                      {acct.activeSessionCount}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      <span
                        className={
                          acct.isActive ? 'text-[var(--lo-sage)]' : 'text-[var(--lo-coral)]'
                        }
                      >
                        {acct.isActive ? 'Active' : 'Suspended'}
                      </span>
                      {acct.mustChangePassword ? (
                        <span className="ml-2 text-[10px] text-[var(--lo-muted)]">
                          · temp pw
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {acct.role === 'founder' ? (
                        <span className="font-mono text-[11px] text-[var(--lo-muted)]">
                          Owner account · manage via Account page
                        </span>
                      ) : (
                      <div className="inline-flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => openEditDrawer(acct)}
                          className="text-[var(--lo-text)] hover:text-[var(--lo-accent)]"
                        >
                          Edit Access
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleResetPassword(acct)}
                          className="inline-flex items-center gap-1 text-[var(--lo-muted)] hover:text-[var(--lo-text)]"
                        >
                          <KeyRound className="h-3 w-3" />
                          Reset PW
                        </button>
                        <button
                          type="button"
                          disabled={isLastFounder}
                          onClick={() => void handleToggleStatus(acct)}
                          className="text-[var(--lo-muted)] hover:text-[var(--lo-text)] disabled:opacity-40"
                        >
                          {acct.isActive ? 'Suspend' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => void handleDelete(acct)}
                          aria-label={`Remove ${acct.name}`}
                          className="text-[var(--lo-coral)] hover:opacity-80 disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Create / Edit Slide-Over Drawer */}
      {drawerMode ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setDrawerMode(null)}
          />
          <form
            onSubmit={handleSubmitDrawer}
            className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[var(--lo-border)] bg-[var(--lo-surface)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--lo-border)] px-6 py-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--lo-accent)]" />
                <h2 className="text-sm font-semibold text-[var(--lo-text)]">
                  {drawerMode === 'create' ? 'Create Account' : `Edit Access — ${drawerMode.name}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerMode(null)}
                aria-label="Close drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--lo-border)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
                    Full Name
                  </label>
                  <input
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
                    Login Email
                  </label>
                  <input
                    required
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
                  Linked Team Profile
                </label>
                <select
                  value={formTeamSlug}
                  onChange={(e) => setFormTeamSlug(e.target.value)}
                  className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-xs"
                >
                  <option value="">None</option>
                  {(catalog?.teamMembers ?? []).map((member) => (
                    <option key={member.slug} value={member.slug}>
                      {member.name} — {member.craft}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[var(--lo-muted)]">
                  Shown on this member&apos;s Account page using their public roster photo and bio.
                </p>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
                  Role Preset
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {ROLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => applyRolePreset(opt.value)}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                        formRole === opt.value
                          ? 'border-[var(--lo-accent-border)] bg-[var(--lo-accent-soft)] text-[var(--lo-accent)]'
                          : 'border-[var(--lo-border)] text-[var(--lo-muted)] hover:text-[var(--lo-text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {drawerMode === 'create' ? (
                <div className="space-y-2 rounded-lg border border-[var(--lo-border)] p-3">
                  <label className="flex items-center gap-2 text-xs text-[var(--lo-text)]">
                    <input
                      type="checkbox"
                      checked={useCustomPassword}
                      onChange={(e) => setUseCustomPassword(e.target.checked)}
                    />
                    Enter custom initial password (otherwise auto-generated)
                  </label>
                  {useCustomPassword ? (
                    <input
                      type="text"
                      minLength={10}
                      required
                      value={customPassword}
                      onChange={(e) => setCustomPassword(e.target.value)}
                      placeholder="Minimum 10 characters"
                      className="lo-input w-full rounded-lg px-3 py-1.5 font-mono text-xs"
                    />
                  ) : null}
                </div>
              ) : (
                <label className="flex items-center gap-2 text-xs text-[var(--lo-text)]">
                  <input
                    type="checkbox"
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                  />
                  Account active
                </label>
              )}

              {/* Grouped Feature Visibility Matrix */}
              <div className="space-y-3 border-t border-[var(--lo-border)] pt-4">
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--lo-accent)]">
                  Feature Visibility Matrix
                </p>
                {formRole === 'founder' ? (
                  <p className="text-xs text-[var(--lo-muted)]">
                    Founders always have access to every feature.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {groupedCatalog.map(([group, items]) => (
                      <div
                        key={group}
                        className="rounded-lg border border-[var(--lo-border)] p-3"
                      >
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--lo-muted)]">
                          {group}
                        </p>
                        <div className="mt-2 space-y-2">
                          {items.map((item) => (
                            <label
                              key={item.key}
                              className="flex cursor-pointer items-start gap-2.5 text-xs"
                            >
                              <input
                                type="checkbox"
                                checked={formPerms.includes(item.key)}
                                onChange={() => togglePermission(item.key)}
                                className="mt-0.5"
                              />
                              <span>
                                <span className="font-medium text-[var(--lo-text)]">
                                  {item.label}
                                </span>
                                <span className="block text-[11px] text-[var(--lo-muted)]">
                                  {item.description}
                                </span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--lo-border)] px-6 py-4">
              <button
                type="button"
                onClick={() => setDrawerMode(null)}
                className="h-9 rounded-lg border border-[var(--lo-border)] px-4 text-xs text-[var(--lo-muted)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-4 text-xs font-semibold text-[#100D0B] disabled:opacity-60"
              >
                {saving ? 'Saving...' : drawerMode === 'create' ? 'Create Account' : 'Save Access'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* One-Time Credential Hand-Off Modal */}
      {reveal ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="lo-card w-full max-w-md space-y-4 rounded-2xl p-6">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--lo-accent)]">
                Shown Once Only
              </p>
              <h2 className="mt-1 text-base font-semibold text-[var(--lo-text)]">{reveal.title}</h2>
              <p className="mt-1 text-xs text-[var(--lo-muted)]">
                Copy these credentials now. The user can set their own password inside Account &amp;
                Security.
              </p>
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--lo-border)] bg-[var(--lo-elevated)] p-4 font-mono text-xs">
              <div>
                <span className="text-[var(--lo-muted)]">Email: </span>
                <span className="text-[var(--lo-text)]">{reveal.email}</span>
              </div>
              <div>
                <span className="text-[var(--lo-muted)]">Temp Password: </span>
                <span className="font-semibold text-[var(--lo-accent)]">{reveal.password}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => void copyCredentials()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3.5 text-xs font-semibold text-[#100D0B]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Credentials'}
              </button>
              <button
                type="button"
                onClick={() => setReveal(null)}
                className="h-9 rounded-lg border border-[var(--lo-border)] px-3.5 text-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
