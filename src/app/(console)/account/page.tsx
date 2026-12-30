'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Loader2, Save } from 'lucide-react'
import { useAdminUser, useAdminUserActions } from '@/components/admin-user-provider'
import { useToast } from '@/components/toast-provider'
import { ApiClientError, apiFetch } from '@/lib/api-client'
import type { AdminSessionItem, AdminUser } from '@/lib/api-types'

export default function AccountSettingsPage() {
  const user = useAdminUser()
  const { setUser } = useAdminUserActions()
  const router = useRouter()
  const { pushToast } = useToast()

  // Profile state
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [emailPassword, setEmailPassword] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  // Password state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [revokeOthers, setRevokeOthers] = useState(true)
  const [savingPassword, setSavingPassword] = useState(false)

  // Sessions state
  const [sessions, setSessions] = useState<AdminSessionItem[]>([])
  const [loadingSessions, setLoadingSessions] = useState(true)

  useEffect(() => {
    setName(user.name)
    setEmail(user.email)
  }, [user.name, user.email])

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true)
    try {
      const res = await apiFetch<{ sessions: AdminSessionItem[] }>('/auth/sessions')
      setSessions(res.sessions)
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to load sessions', 'error')
    } finally {
      setLoadingSessions(false)
    }
  }, [pushToast])

  useEffect(() => {
    void loadSessions()
  }, [loadSessions])

  const emailChanged = email.trim().toLowerCase() !== user.email.toLowerCase()

  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSavingProfile(true)
    try {
      const res = await apiFetch<{ user: AdminUser }>('/auth/account/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          ...(emailChanged ? { currentPassword: emailPassword } : {}),
        }),
      })
      setUser(res.user)
      setEmailPassword('')
      pushToast('Profile updated', 'success')
      router.refresh()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Profile update failed', 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleChangePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      pushToast('New passwords do not match', 'error')
      return
    }
    setSavingPassword(true)
    try {
      await apiFetch('/auth/account/password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword,
          newPassword,
          revokeOtherSessions: revokeOthers,
        }),
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setUser({ ...user, mustChangePassword: false })
      pushToast('Password updated', 'success')
      void loadSessions()
      router.refresh()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Password change failed', 'error')
    } finally {
      setSavingPassword(false)
    }
  }

  async function handleRevoke(sessionId: string, isCurrent: boolean) {
    try {
      await apiFetch(`/auth/sessions/${sessionId}`, { method: 'DELETE' })
      pushToast('Session revoked', 'success')
      if (isCurrent) {
        router.push('/login')
        return
      }
      void loadSessions()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Revoke failed', 'error')
    }
  }

  async function handleLogoutAll() {
    try {
      await apiFetch('/auth/logout-all', { method: 'POST' })
      pushToast('Signed out of all devices', 'success')
      router.push('/login')
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Action failed', 'error')
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
          Personal Settings
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
          Account &amp; Security
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile & Login Email */}
        <form onSubmit={handleSaveProfile} className="lo-card space-y-4 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[var(--lo-text)]">Profile &amp; Login Email</h2>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
              Display Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
              Login Email
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
            />
          </div>
          {emailChanged ? (
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-accent)]">
                Current Password (required to change email)
              </label>
              <input
                required
                type="password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
              />
            </div>
          ) : null}
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-4 text-xs font-semibold text-[#100D0B] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="lo-card space-y-4 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[var(--lo-text)]">Change Password</h2>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
              Current Password
            </label>
            <input
              required
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
              New Password (min 10 chars)
            </label>
            <div className="relative mt-1">
              <input
                required
                minLength={10}
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="lo-input w-full rounded-lg px-3 py-2 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((p) => !p)}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-[var(--lo-muted)]"
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
              Confirm New Password
            </label>
            <input
              required
              minLength={10}
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="lo-input mt-1 w-full rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--lo-muted)]">
            <input
              type="checkbox"
              checked={revokeOthers}
              onChange={(e) => setRevokeOthers(e.target.checked)}
            />
            Sign out all other devices
          </label>
          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-4 text-xs font-semibold text-[#100D0B] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* My Active Sessions */}
      <section className="lo-card overflow-x-auto rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--lo-border)] px-5 py-4">
          <h2 className="text-sm font-semibold text-[var(--lo-text)]">My Active Sessions</h2>
          <button
            type="button"
            onClick={() => void handleLogoutAll()}
            className="rounded-lg border border-[var(--lo-coral)]/40 px-3 py-1.5 text-xs text-[var(--lo-coral)] hover:bg-[var(--lo-coral-soft)]"
          >
            Sign Out Everywhere
          </button>
        </div>

        {loadingSessions ? (
          <div className="flex items-center justify-center p-10 text-xs text-[var(--lo-muted)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading sessions...
          </div>
        ) : (
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-[var(--lo-border)] font-mono text-[10px] uppercase tracking-wider text-[var(--lo-muted)]">
              <tr>
                <th className="px-5 py-2.5 font-medium">Device</th>
                <th className="px-5 py-2.5 font-medium">IP</th>
                <th className="px-5 py-2.5 font-medium">Expires</th>
                <th className="px-5 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lo-border)]">
              {sessions.map((sess) => (
                <tr key={sess.id}>
                  <td className="max-w-[260px] truncate px-5 py-3 text-[var(--lo-text)]">
                    {sess.userAgent || 'Unknown browser'}
                    {sess.isCurrent ? (
                      <span className="ml-2 font-mono text-[10px] text-[var(--lo-accent)]">
                        Current
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-3 font-mono text-[var(--lo-muted)]">
                    {sess.ipAddress || '—'}
                  </td>
                  <td className="px-5 py-3 font-mono text-[var(--lo-muted)]">
                    {new Date(sess.expiresAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void handleRevoke(sess.id, sess.isCurrent)}
                      className="text-[var(--lo-coral)] hover:underline"
                    >
                      Revoke
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
