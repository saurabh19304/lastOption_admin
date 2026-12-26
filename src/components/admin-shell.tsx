'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  BookOpen,
  Download,
  FileJson,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Moon,
  Sun,
  X,
} from 'lucide-react'
import { useTheme } from '@/components/theme-provider'
import { ToastProvider, useToast } from '@/components/toast-provider'

interface AdminShellProps {
  openFeedbackCount: number
  children: ReactNode
}

function AdminShellInner({ openFeedbackCount, children }: AdminShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { theme, toggleTheme } = useTheme()
  const { notify } = useToast()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const navItems = [
    { href: '/', label: 'Overview', icon: LayoutDashboard },
    { href: '/subjects', label: 'Subjects & Catalog', icon: BookOpen },
    { href: '/import', label: 'Bulk JSON Import', icon: FileJson },
    {
      href: '/feedback',
      label: 'Feedback & Requests',
      icon: MessageSquareWarning,
      badge: openFeedbackCount,
    },
  ]

  const handleSignOut = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/login')
      router.refresh()
    } catch {
      notify('Could not sign out. Try again.', 'error')
    }
  }

  const railContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <Link
          href="/"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-2.5 px-2"
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold"
            style={{ backgroundColor: 'var(--lo-coral)', color: '#FFFFFF' }}
          >
            LO
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-[var(--lo-text)]">
              lastoption
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lo-accent)]">
              Founder Console
            </p>
          </div>
        </Link>

        <nav aria-label="Console navigation" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors duration-150"
                style={{
                  backgroundColor: isActive
                    ? 'var(--lo-accent-soft)'
                    : 'transparent',
                  borderColor: isActive
                    ? 'var(--lo-accent-border)'
                    : 'transparent',
                  color: isActive ? 'var(--lo-accent)' : 'var(--lo-muted)',
                }}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className="rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
                    style={{
                      backgroundColor: 'var(--lo-coral-soft)',
                      color: 'var(--lo-coral)',
                    }}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="space-y-1.5 border-t border-[var(--lo-border)] pt-4">
        <a
          href="/api/export"
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--lo-muted)] transition-colors hover:bg-[var(--lo-elevated)] hover:text-[var(--lo-text)]"
        >
          <Download className="h-4 w-4" />
          Export Catalog JSON
        </a>

        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--lo-muted)] transition-colors hover:bg-[var(--lo-elevated)] hover:text-[var(--lo-text)]"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
          {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--lo-muted)] transition-colors hover:bg-[var(--lo-coral-soft)] hover:text-[var(--lo-coral)]"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[var(--lo-bg)] text-[var(--lo-text)]">
      {/* Fixed 240px Desktop Rail */}
      <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 border-r border-[var(--lo-border)] bg-[var(--lo-surface)] lg:block">
        {railContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen ? (
        <div
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="h-full w-[260px] border-r border-[var(--lo-border)] bg-[var(--lo-surface)]"
          >
            <div className="flex justify-end p-3 pb-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg border border-[var(--lo-border)] p-1.5 text-[var(--lo-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {railContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-[var(--lo-border)] bg-[var(--lo-surface)]/90 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--lo-border)] text-[var(--lo-text)]"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--lo-accent)]">
            LastOption Console
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--lo-border)] text-[var(--lo-muted)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}

export function AdminShell(props: AdminShellProps) {
  return (
    <ToastProvider>
      <AdminShellInner {...props} />
    </ToastProvider>
  )
}
