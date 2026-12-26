import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { verifyAdminSession } from '@/lib/auth'
import { getDashboardStats } from '@/lib/store'
import { AdminShell } from '@/components/admin-shell'

export default async function ConsoleLayout({
  children,
}: {
  children: ReactNode
}) {
  const authed = await verifyAdminSession()
  if (!authed) {
    redirect('/login')
  }

  const stats = await getDashboardStats()

  return (
    <AdminShell openFeedbackCount={stats.openFeedback}>
      {children}
    </AdminShell>
  )
}
