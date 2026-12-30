'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react'
import { ApiClientError, apiFetch } from '@/lib/api-client'
import type { AdminUser } from '@/lib/api-types'
import { getDefaultRouteForUser } from '@/lib/permissions'

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const data = await apiFetch<{ user: AdminUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      })
      router.push(getDefaultRouteForUser(data.user))
      router.refresh()
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 429) {
          setError('Too many login attempts. Please wait 15 minutes and try again.')
        } else {
          setError(err.message)
        }
      } else {
        setError('Could not connect to the backend API.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-[var(--lo-coral)]/40 bg-[var(--lo-coral-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--lo-coral)]"
        >
          {error}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="admin-email"
          className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--lo-muted)]"
        >
          Email
        </label>
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@lastoption.in"
          className="lo-input mt-1.5 w-full rounded-xl px-3.5 py-2.5 text-sm"
        />
      </div>

      <div>
        <label
          htmlFor="admin-password"
          className="block font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--lo-muted)]"
        >
          Password
        </label>
        <div className="relative mt-1.5">
          <input
            id="admin-password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            className="lo-input w-full rounded-xl px-3.5 py-2.5 pr-10 text-sm"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-[var(--lo-muted)] hover:text-[var(--lo-text)]"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--lo-accent)] px-4 text-sm font-semibold text-[#100D0B] transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            Sign In
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
    </form>
  )
}
