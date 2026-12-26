import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/auth'
import { SubjectRecordSchema } from '@/lib/schema'
import { listSubjects, upsertSubject } from '@/lib/store'

export async function GET(request: Request) {
  const unauth = await requireAdminApi()
  if (unauth) return unauth

  const { searchParams } = new URL(request.url)
  const branch = searchParams.get('branch') ?? undefined
  const sem = searchParams.get('sem') ?? undefined
  const q = searchParams.get('q') ?? undefined
  const subjects = await listSubjects({ branch, sem, q })
  return NextResponse.json({ subjects })
}

export async function POST(request: Request) {
  const unauth = await requireAdminApi()
  if (unauth) return unauth

  try {
    const body: unknown = await request.json()
    const parsed = SubjectRecordSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }
    const saved = await upsertSubject(parsed.data)
    return NextResponse.json({ subject: saved }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
}
