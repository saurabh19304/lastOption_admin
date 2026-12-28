'use client'

import { createContext, useContext, type ReactNode } from 'react'
import type { AdminUser } from '@/lib/api-types'

const AdminUserContext = createContext<AdminUser | null>(null)

export function AdminUserProvider({
  user,
  children,
}: {
  user: AdminUser
  children: ReactNode
}) {
  return <AdminUserContext.Provider value={user}>{children}</AdminUserContext.Provider>
}

export function useAdminUser(): AdminUser {
  const user = useContext(AdminUserContext)
  if (!user) {
    throw new Error('useAdminUser must be used inside AdminUserProvider')
  }
  return user
}
