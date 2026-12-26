import { listSubjects } from '@/lib/store'
import { SubjectsDirectoryClient } from '@/components/subjects-directory-client'

export const dynamic = 'force-dynamic'

export default async function SubjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string }>
}) {
  const sp = await searchParams
  const subjects = await listSubjects()
  return (
    <SubjectsDirectoryClient
      initialSubjects={subjects}
      initialBranch={sp.branch ?? 'all'}
    />
  )
}
