'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminUser } from '@/components/admin-user-provider'
import type { AdminPermission } from '@/lib/api-types'
import { getDefaultRouteForUser, hasAnyPermission } from '@/lib/permissions'

export function PermissionGate({
  anyOf,
  founderOnly = false,
  children,
}: {
  anyOf: readonly AdminPermission[]
  founderOnly?: boolean
  children: ReactNode
}) {
  const user = useAdminUser()
  const router = useRouter()
  const allowed = (!founderOnly || user.role === 'founder') && hasAnyPermission(user, anyOf)

  useEffect(() => {
    if (!allowed) {
      router.replace(getDefaultRouteForUser(user))
    }
  }, [allowed, router, user])

  if (!allowed) {
    return null
  }

  return <>{children}</>
}
