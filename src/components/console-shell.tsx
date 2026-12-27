'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Activity,
  BookOpen,
  CalendarDays,
  ExternalLink,
  FileJson,
  ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Sun,
  Users,
  X,
} from 'lucide-react'
import { apiFetch } from '@/lib/api-client'
import { useAdminUser } from './admin-user-provider'
import { useTheme } from './theme-provider'

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/subjects', label: 'Subjects', icon: BookOpen },
  { href: '/listings', label: 'Listings & Timetable', icon: CalendarDays },
  { href: '/import', label: 'Bulk JSON Import', icon: FileJson },
  { href: '/media', label: 'Media Library', icon: ImageIcon },
  { href: '/team', label: 'Team Roster', icon: Users },
  { href: '/feedback', label: 'Feedback Queue', icon: MessageSquare, showBadge: true },
  { href: '/ops', label: 'Ops & Sessions', icon: Activity },
] as const

export function ConsoleShell({
  openFeedbackCount,
  children,
}: {
  openFeedbackCount: number
  children: ReactNode
}) {
  const user = useAdminUser()
  const pathname = usePathname()
  const router = useRouter()
  const { theme, toggleTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)
  const mainSiteUrl = process.env.NEXT_PUBLIC_MAIN_SITE_URL || 'http://localhost:3000'

  async function handleLogout() {
    try {
      await apiFetch('/auth/logout', { method: 'POST' })
    } catch {
      // Redirect even if cookie already expired.
    }
    router.push('/login')
    router.refresh()
  }

  function renderNav() {
    return (
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center justify-between border-b border-[var(--lo-border)] px-5">
          <Link href="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--lo-coral)] font-mono text-[11px] font-bold text-[#100D0B]">
              LO
            </span>
            <span className="text-sm font-semibold tracking-tight text-[var(--lo-text)]">
              lastoption
            </span>
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lo-muted)]">
            Console
          </span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Console navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-[var(--lo-accent-soft)] font-medium text-[var(--lo-accent)]'
                    : 'text-[var(--lo-muted)] hover:bg-[var(--lo-elevated)] hover:text-[var(--lo-text)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {'showBadge' in item && item.showBadge && openFeedbackCount > 0 ? (
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--lo-coral)]">
                    {openFeedbackCount}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>

        <div className="space-y-3 border-t border-[var(--lo-border)] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[var(--lo-text)]">{user.name}</p>
              <p className="truncate font-mono text-[10px] text-[var(--lo-muted)]">{user.email}</p>
            </div>
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wider ${
                user.role === 'founder'
                  ? 'bg-[var(--lo-accent-soft)] text-[var(--lo-accent)]'
                  : 'bg-[var(--lo-elevated)] text-[var(--lo-muted)]'
              }`}
            >
              {user.role}
            </span>
          </div>

          <a
            href={mainSiteUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg border border-[var(--lo-border)] bg-[var(--lo-elevated)] px-3 py-1.5 text-xs text-[var(--lo-text)] transition-colors hover:border-[var(--lo-accent-border)]"
          >
            <span>View Live Site</span>
            <ExternalLink className="h-3.5 w-3.5 text-[var(--lo-muted)]" />
          </a>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--lo-border)] text-xs text-[var(--lo-muted)] transition-colors hover:text-[var(--lo-text)]"
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--lo-border)] text-xs text-[var(--lo-muted)] transition-colors hover:border-[var(--lo-coral)]/40 hover:text-[var(--lo-coral)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-[var(--lo-bg)] text-[var(--lo-text)]">
      {/* Desktop Rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[240px] border-r border-[var(--lo-border)] bg-[var(--lo-surface)] lg:block">
        {renderNav()}
      </aside>

      {/* Mobile Top Bar */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--lo-border)] bg-[var(--lo-surface)] px-4 lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--lo-coral)] font-mono text-[11px] font-bold text-[#100D0B]">
            LO
          </span>
          <span className="text-sm font-semibold">lastoption</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--lo-border)]"
        >
          <Menu className="h-4 w-4" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[260px] border-r border-[var(--lo-border)] bg-[var(--lo-surface)]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--lo-border)]"
            >
              <X className="h-4 w-4" />
            </button>
            {renderNav()}
          </aside>
        </div>
      ) : null}

      <main className="min-w-0 flex-1 pt-14 lg:pl-[240px] lg:pt-0">
        <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8">{children}</div>
      </main>
    </div>
  )
}
