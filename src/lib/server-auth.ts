import 'server-only'
import { cookies } from 'next/headers'
import type { AdminUser } from './api-types'

function getBackendUrl(): string {
  return (process.env.BACKEND_API_URL || 'http://localhost:4000').replace(/\/+$/, '')
}

export async function getServerAdminUser(): Promise<{
  user: AdminUser | null
  backendOffline: boolean
}> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join('; ')

  if (!cookieHeader) {
    return { user: null, backendOffline: false }
  }

  try {
    const res = await fetch(`${getBackendUrl()}/v1/auth/me`, {
      method: 'GET',
      headers: {
        cookie: cookieHeader,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })

    if (!res.ok) {
      return { user: null, backendOffline: res.status >= 500 }
    }

    const data = (await res.json()) as { user: AdminUser }
    return { user: data.user, backendOffline: false }
  } catch {
    return { user: null, backendOffline: true }
  }
}

export async function serverApiFetch<T>(path: string): Promise<T | null> {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join('; ')

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  try {
    const res = await fetch(`${getBackendUrl()}/v1${normalizedPath}`, {
      method: 'GET',
      headers: {
        cookie: cookieHeader,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}
