import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/auth'
import { BulkImportPayloadSchema } from '@/lib/schema'
import { bulkImport } from '@/lib/store'

export async function POST(request: Request) {
  const unauth = await requireAdminApi()
  if (unauth) return unauth

  const { searchParams } = new URL(request.url)
  const dryRun = searchParams.get('dryRun') === 'true'

  try {
    const body: unknown = await request.json()
    const parsed = BulkImportPayloadSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Schema validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const result = await bulkImport(parsed.data, dryRun)
    return NextResponse.json(result)
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to process import.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
