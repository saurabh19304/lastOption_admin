import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/auth'
import { SubjectRecordSchema } from '@/lib/schema'
import { deleteSubject, getSubject, upsertSubject } from '@/lib/store'

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const unauth = await requireAdminApi()
  if (unauth) return unauth

  const { slug } = await context.params
  const subject = await getSubject(slug)
  if (!subject) {
    return NextResponse.json({ error: 'Subject not found' }, { status: 404 })
  }
  return NextResponse.json({ subject })
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const unauth = await requireAdminApi()
  if (unauth) return unauth

  const { slug } = await context.params
  const existing = await getSubject(slug)
  if (!existing) {
    return NextResponse.json({ error: 'Subject not found' }, { status: 404 })
  }

  try {
    const body: unknown = await request.json()
    const merged = { ...existing, ...(typeof body === 'object' && body ? body : {}) }
    const parsed = SubjectRecordSchema.safeParse(merged)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }
    const saved = await upsertSubject(parsed.data)
    return NextResponse.json({ subject: saved })
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const unauth = await requireAdminApi()
  if (unauth) return unauth

  const { slug } = await context.params
  const removed = await deleteSubject(slug)
  if (!removed) {
    return NextResponse.json({ error: 'Subject not found' }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
