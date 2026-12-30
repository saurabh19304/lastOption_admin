import 'server-only'
import http from 'node:http'
import https from 'node:https'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { AdminPermission, AdminUser } from './api-types'
import { getDefaultRouteForUser, hasAnyPermission } from './permissions'

function getBackendUrl(): string {
  return (process.env.BACKEND_API_URL || 'http://127.0.0.1:4100').replace(/\/+$/, '')
}

/**
 * Server-only backend request using node:http / node:https instead of global fetch.
 * Next.js dev mode records global fetch Response objects (including their full backend
 * URL, e.g. http://127.0.0.1:4100/...) into React Flight debug chunks in page HTML.
 * Using node:http keeps the admin backend origin completely out of SSR HTML/RSC payloads.
 */
function requestBackendJson(
  path: string,
  cookieHeader: string,
  timeoutMs: number,
): Promise<{ status: number; data: unknown }> {
  const target = new URL(`${getBackendUrl()}${path}`)
  const client = target.protocol === 'https:' ? https : http

  return new Promise((resolve, reject) => {
    const req = client.request(
      target,
      {
        method: 'GET',
        headers: {
          cookie: cookieHeader,
          Accept: 'application/json',
        },
      },
      (res) => {
        const chunks: Buffer[] = []
        let size = 0
        res.on('data', (chunk: Buffer) => {
          size += chunk.length
          if (size > 10 * 1024 * 1024) {
            req.destroy(new Error('Backend response too large'))
            return
          }
          chunks.push(chunk)
        })
        res.on('end', () => {
          const status = res.statusCode ?? 500
          const raw = Buffer.concat(chunks).toString('utf8')
          let data: unknown = null
          if (raw.length > 0) {
            try {
              data = JSON.parse(raw)
            } catch {
              data = null
            }
          }
          resolve({ status, data })
        })
        res.on('error', reject)
      },
    )

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('Backend request timed out'))
    })
    req.on('error', reject)
    req.end()
  })
}

function getCookieHeaderFromStore(
  cookieStore: Awaited<ReturnType<typeof cookies>>,
): string {
  return cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join('; ')
}

export async function getServerAdminUser(): Promise<{
  user: AdminUser | null
  backendOffline: boolean
}> {
  const cookieStore = await cookies()
  const cookieHeader = getCookieHeaderFromStore(cookieStore)

  if (!cookieHeader) {
    return { user: null, backendOffline: false }
  }

  try {
    const res = await requestBackendJson('/v1/auth/me', cookieHeader, 4000)

    if (res.status < 200 || res.status >= 300) {
      return { user: null, backendOffline: res.status >= 500 }
    }

    const data = res.data as { user: AdminUser } | null
    if (!data?.user) {
      return { user: null, backendOffline: true }
    }
    return { user: data.user, backendOffline: false }
  } catch {
    return { user: null, backendOffline: true }
  }
}

export async function requireServerPermission(
  anyOf: readonly AdminPermission[],
): Promise<AdminUser> {
  const { user } = await getServerAdminUser()
  if (!user) {
    redirect('/login')
  }
  if (!hasAnyPermission(user, anyOf)) {
    redirect(getDefaultRouteForUser(user))
  }
  return user
}

export async function serverApiFetch<T>(path: string): Promise<T | null> {
  const cookieStore = await cookies()
  const cookieHeader = getCookieHeaderFromStore(cookieStore)

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  try {
    const res = await requestBackendJson(`/v1${normalizedPath}`, cookieHeader, 5000)
    if (res.status < 200 || res.status >= 300) return null
    return res.data as T
  } catch {
    return null
  }
}
