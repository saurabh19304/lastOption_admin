'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { AdminUser } from '@/lib/api-types'

interface AdminUserContextValue {
  user: AdminUser
  setUser: (next: AdminUser) => void
}

const AdminUserContext = createContext<AdminUserContextValue | null>(null)

export function AdminUserProvider({
  user: initialUser,
  children,
}: {
  user: AdminUser
  children: ReactNode
}) {
  const [user, setUser] = useState<AdminUser>(initialUser)

  useEffect(() => {
    setUser(initialUser)
  }, [initialUser])

  return (
    <AdminUserContext.Provider value={{ user, setUser }}>
      {children}
    </AdminUserContext.Provider>
  )
}

export function useAdminUser(): AdminUser {
  const ctx = useContext(AdminUserContext)
  if (!ctx) {
    throw new Error('useAdminUser must be used inside AdminUserProvider')
  }
  return ctx.user
}

export function useAdminUserActions(): { setUser: (next: AdminUser) => void } {
  const ctx = useContext(AdminUserContext)
  if (!ctx) {
    throw new Error('useAdminUserActions must be used inside AdminUserProvider')
  }
  return { setUser: ctx.setUser }
}
