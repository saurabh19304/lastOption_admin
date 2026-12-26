import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getSessionCookieOptions,
  verifyPassword,
} from '@/lib/auth'

const LoginSchema = z.object({
  password: z.string().min(1, 'Password is required'),
})

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json()
    const parsed = LoginSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please enter your admin password.' },
        { status: 400 },
      )
    }

    const check = verifyPassword(parsed.data.password)
    if (!check.ok) {
      return NextResponse.json(
        { error: check.error ?? 'Invalid password.' },
        { status: check.error ? 500 : 401 },
      )
    }

    const token = createSessionToken()
    if (!token) {
      return NextResponse.json(
        { error: 'Server auth is not configured (missing ADMIN_SESSION_SECRET).' },
        { status: 500 },
      )
    }

    const res = NextResponse.json({ ok: true })
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions())
    return res
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }
}
