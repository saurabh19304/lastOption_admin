import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminApi } from '@/lib/auth'
import { SubjectQuestionSchema } from '@/lib/schema'
import { deleteQuestion, upsertQuestion } from '@/lib/store'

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
    const parsed = SubjectQuestionSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }
    const updated = await upsertQuestion(slug, parsed.data)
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
      return NextResponse.json({ error: 'Missing question id' }, { status: 400 })
    }
    const updated = await deleteQuestion(slug, parsed.data.id)
    if (!updated) {
      return NextResponse.json({ error: 'Subject not found' }, { status: 404 })
    }
    return NextResponse.json({ subject: updated })
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
}
