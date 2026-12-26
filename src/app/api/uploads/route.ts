import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/auth'

const MAX_BYTES = 5 * 1024 * 1024 // 5 MB
const ALLOWED_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
}

export async function POST(request: Request) {
  const unauth = await requireAdminApi()
  if (unauth) return unauth

  try {
    const formData = await request.formData()
    const file = formData.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 })
    }

    const ext = ALLOWED_MIME[file.type]
    if (!ext) {
      return NextResponse.json(
        { error: 'Unsupported file type. Allowed: PNG, JPG, WEBP, SVG, PDF.' },
        { status: 400 },
      )
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'File exceeds 5 MB limit.' },
        { status: 400 },
      )
    }

    const baseName = file.name
      .replace(/\.[^/.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40)
    const id = crypto.randomBytes(4).toString('hex')
    const filename = `${baseName || 'asset'}-${id}.${ext}`

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'rgpv')
    await fs.mkdir(uploadDir, { recursive: true })
    const buffer = Buffer.from(await file.arrayBuffer())
    await fs.writeFile(path.join(uploadDir, filename), buffer)

    const r2Base = process.env.R2_PUBLIC_BASE_URL?.trim().replace(/\/+$/, '')
    const url = r2Base ? `${r2Base}/rgpv/${filename}` : `/uploads/rgpv/${filename}`

    return NextResponse.json({ url, filename }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Upload failed.' }, { status: 500 })
  }
}
