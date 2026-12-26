import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export const SESSION_COOKIE_NAME = 'lo_admin_session'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 days

let warnedDevFallback = false

function getAdminPassword(): string | null {
  const configured = process.env.ADMIN_PASSWORD?.trim()
  if (configured) return configured

  if (process.env.NODE_ENV !== 'production') {
    if (!warnedDevFallback) {
      warnedDevFallback = true
      console.warn(
        '[lastoption-admin] ADMIN_PASSWORD is not set — using dev-only fallback password "lastoption-dev". Set ADMIN_PASSWORD in .env.local before deploying.',
      )
    }
    return 'lastoption-dev'
  }
  return null
}

function getSessionSecret(): string | null {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim()
  if (configured) return configured

  if (process.env.NODE_ENV !== 'production') {
    return 'lastoption-dev-hmac-secret-change-in-production'
  }
  return null
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

function signToken(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url')
}

export function verifyPassword(input: string): { ok: boolean; error?: string } {
  const expected = getAdminPassword()
  if (!expected) {
    return {
      ok: false,
      error: 'Server auth is not configured (missing ADMIN_PASSWORD).',
    }
  }
  return { ok: safeEqual(input, expected) }
}

export function createSessionToken(): string | null {
  const secret = getSessionSecret()
  if (!secret) return null
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS
  const nonce = crypto.randomBytes(12).toString('base64url')
  const payload = `${exp}.${nonce}`
  const sig = signToken(payload, secret)
  return `${payload}.${sig}`
}

export function validateSessionToken(token: string | undefined): boolean {
  if (!token) return false
  const secret = getSessionSecret()
  if (!secret) return false

  const parts = token.split('.')
  if (parts.length !== 3) return false
  const [expRaw, nonce, sig] = parts
  const exp = Number(expRaw)
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false
  }
  const expectedSig = signToken(`${expRaw}.${nonce}`, secret)
  return safeEqual(sig, expectedSig)
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  }
}

export async function verifyAdminSession(): Promise<boolean> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE_NAME)?.value
  return validateSessionToken(token)
}

export async function requireAdminApi(): Promise<NextResponse | null> {
  const ok = await verifyAdminSession()
  if (!ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return null
}
