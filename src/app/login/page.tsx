import { redirect } from 'next/navigation'
import { verifyAdminSession } from '@/lib/auth'
import { LoginForm } from '@/components/login-form'

export default async function LoginPage() {
  if (await verifyAdminSession()) {
    redirect('/')
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--lo-bg)] p-4">
      <div className="lo-card w-full max-w-sm rounded-2xl p-6 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl font-mono text-sm font-bold"
            style={{ backgroundColor: 'var(--lo-coral)', color: '#FFFFFF' }}
          >
            LO
          </span>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--lo-accent)]">
            Founder Console · Private
          </p>
          <h1 className="mt-1.5 text-xl font-bold tracking-tight text-[var(--lo-text)]">
            lastoption Admin
          </h1>
          <p className="mt-1 text-xs text-[var(--lo-muted)]">
            Internal catalog, diagram studio &amp; PYQ operations.
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  )
}
