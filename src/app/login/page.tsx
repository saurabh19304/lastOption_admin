import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/login-form'
import { getDefaultRouteForUser } from '@/lib/permissions'
import { getServerAdminUser } from '@/lib/server-auth'

export default async function LoginPage() {
  const { user, backendOffline } = await getServerAdminUser()
  if (user) {
    redirect(getDefaultRouteForUser(user))
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--lo-bg)] px-4 py-12">
      <div className="lo-card w-full max-w-md rounded-2xl p-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--lo-coral)] font-mono text-xs font-bold text-[#100D0B]">
              LO
            </span>
            <span className="text-base font-semibold tracking-tight text-[var(--lo-text)]">
              lastoption
            </span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--lo-accent)]">
            Workspace · Private
          </span>
        </div>

        <h1 className="mt-6 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
          Sign in to console
        </h1>
        <p className="mt-1.5 text-sm text-[var(--lo-muted)]">
          Authenticated via Argon2id opaque session cookies on LastOption API.
        </p>

        {backendOffline ? (
          <div className="mt-5 rounded-xl border border-[var(--lo-coral)]/40 bg-[var(--lo-coral-soft)] px-4 py-3 text-xs text-[var(--lo-coral)]">
            Backend API appears unreachable at{' '}
            <code className="font-mono">
              {process.env.BACKEND_API_URL || 'http://localhost:4000'}
            </code>
            . Start <code className="font-mono">lastOption_backend</code> first.
          </div>
        ) : null}

        <LoginForm />
      </div>
    </main>
  )
}
