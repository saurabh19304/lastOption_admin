import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdminApi } from '@/lib/auth'
import { FeedbackStatusSchema } from '@/lib/schema'
import { listFeedback, updateFeedbackStatus } from '@/lib/store'

const PatchSchema = z.object({
  id: z.string().min(1),
  status: FeedbackStatusSchema,
})

export async function GET(request: Request) {
  const unauth = await requireAdminApi()
  if (unauth) return unauth

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') ?? undefined
  const category = searchParams.get('category') ?? undefined
  const items = await listFeedback({ status, category })
  return NextResponse.json({ items })
}

export async function PATCH(request: Request) {
  const unauth = await requireAdminApi()
  if (unauth) return unauth

  try {
    const body: unknown = await request.json()
    const parsed = PatchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }
    const updated = await updateFeedbackStatus(parsed.data.id, parsed.data.status)
    if (!updated) {
      return NextResponse.json({ error: 'Feedback item not found' }, { status: 404 })
    }
    return NextResponse.json({ item: updated })
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
}
