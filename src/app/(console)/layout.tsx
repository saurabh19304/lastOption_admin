import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { AdminUserProvider } from '@/components/admin-user-provider'
import { ConsoleShell } from '@/components/console-shell'
import { ToastProvider } from '@/components/toast-provider'
import type { OpsOverviewResponse } from '@/lib/api-types'
import { hasPermission } from '@/lib/permissions'
import { getServerAdminUser, serverApiFetch } from '@/lib/server-auth'

export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const { user } = await getServerAdminUser()
  if (!user) {
    redirect('/login')
  }

  let openFeedbackCount = 0
  if (hasPermission(user, 'feedback.read') && hasPermission(user, 'overview.view')) {
    const overview = await serverApiFetch<OpsOverviewResponse>('/admin/ops/overview')
    openFeedbackCount = overview?.kpis.openFeedbackCount ?? 0
  }

  return (
    <AdminUserProvider user={user}>
      <ToastProvider>
        <ConsoleShell openFeedbackCount={openFeedbackCount}>{children}</ConsoleShell>
      </ToastProvider>
    </AdminUserProvider>
  )
}
