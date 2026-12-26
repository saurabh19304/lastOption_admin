import { notFound } from 'next/navigation'
import { getSubject } from '@/lib/store'
import { SubjectStudioClient } from '@/components/subject-studio-client'

export const dynamic = 'force-dynamic'

export default async function SubjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const subject = await getSubject(slug)
  if (!subject) notFound()
  return <SubjectStudioClient initialSubject={subject} />
}
