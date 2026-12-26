import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminApi } from '@/lib/auth'
import { PyqPaperRecordSchema } from '@/lib/schema'
import { deletePyqPaper, upsertPyqPaper } from '@/lib/store'

const DeleteSchema = z.object({ id: z.string().min(1) })

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const unauth = await requireAdminApi()
  if (unauth) return unauth

  const { slug } = await context.params
  try {
    const body: unknown = await request.json()
    const parsed = PyqPaperRecordSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }
    const updated = await upsertPyqPaper(slug, parsed.data)
    if (!updated) {
      return NextResponse.json({ error: 'Subject not found' }, { status: 404 })
    }
    return NextResponse.json({ subject: updated })
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  return POST(request, context)
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const unauth = await requireAdminApi()
  if (unauth) return unauth

  const { slug } = await context.params
  try {
    const body: unknown = await request.json()
    const parsed = DeleteSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Missing paper id' }, { status: 400 })
    }
    const updated = await deletePyqPaper(slug, parsed.data.id)
    if (!updated) {
      return NextResponse.json({ error: 'Subject not found' }, { status: 404 })
    }
    return NextResponse.json({ subject: updated })
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
}
