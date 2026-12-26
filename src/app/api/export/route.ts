import { NextResponse } from 'next/server'
import { getDashboardStats, listSubjects, getSubject } from '@/lib/store'
import { SEED_SUBJECTS } from '@/lib/seed-data'
import type { SubjectRecord } from '@/lib/schema'

export async function GET(
  request: Request,
  context: { params: Promise<{ fromCache?: boolean }> },
) {
  try {
    // If fromCache=true, try to read from disk cache first
    const { fromCache } = await context.params

    let subjects: SubjectRecord[]

    if (fromCache === 'true') {
      // Try to read from the runtime catalog file
      const fs = await import('node:fs/promises')
      const path = await import('node:path')
      const runtimeDir = path.join(process.cwd(), 'data', 'runtime')
      const catalogFile = path.join(runtimeDir, 'catalog.json')

      try {
        const raw = await fs.readFile(catalogFile, 'utf-8')
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          subjects = parsed
        } else {
          subjects = SEED_SUBJECTS
        }
      } catch {
        subjects = SEED_SUBJECTS
      }
    } else {
      // Always load fresh from store (which reads from runtime JSON)
      const allSubjects = await listSubjects()
      subjects = allSubjects
    }

    // Transform to frontend-compatible format
    const frontendFormat = subjects.map((s) => ({
      code: s.code,
      slug: s.slug,
      title: s.title,
      branchId: s.branch,
      semId: s.sem,
      paperCount: s.papersChecked,
      papersChecked: s.papersChecked,
      repeatRate: s.repeatRatePercent,
      repeatRatePercent: s.repeatRatePercent,
      lastVerified: s.lastVerified,
      entitySummary: s.entitySummary,
      units: s.unitWeightage?.map((w) => ({
        order: w.unit,
        title: w.title,
        topics: [],
        repeatPercentage: 0,
        estMinutes: 0,
      })) ?? [],
      unitWeightage: s.unitWeightage ?? [],
      questions: (s.questions || []).map((q) => ({
        id: q.id,
        unit: q.unit,
        question: q.questionText,
        repeatCount: 0, // Admin doesn't track this by default
        marks: q.marks,
        estMinutes: q.estMinutes,
        appearances: [],
        sessions: q.sessions || [],
        answerEnglish: '', // Will be filled if available
        answerHinglish: '',
        examFormulaOrKey: q.examFormulaOrKey,
        diagrams: q.diagrams?.map((d) => ({
          id: d.id,
          title: d.title,
          caption: d.caption,
          alt: d.alt,
          src: d.src,
          svgMarkup: d.svgMarkup,
          renderMode: d.renderMode,
          aspectRatio: d.aspectRatio,
        })) ?? [],
      })) ?? [],
      papers: s.pyqPapers?.map((p) => ({
        id: p.id,
        session: p.sessionLabel,
        year: p.year,
        pdfUrl: p.pdfUrl,
        pageImages: p.pageImages?.map((pi) => ({
          pageNumber: pi.pageNumber,
          src: pi.src,
          alt: pi.alt,
          caption: pi.caption,
        })) ?? [],
        solvedQuestions: p.solvedQuestions?.map((sq) => ({
          id: sq.id,
          qNo: sq.qNo,
          unit: sq.unit,
          marks: sq.marks,
          questionText: sq.questionText,
          solutionSteps: sq.solutionSteps,
          examTip: sq.examTip,
          diagrams: sq.diagrams?.map((d) => ({
            id: d.id,
            title: d.title,
            caption: d.caption,
            alt: d.alt,
            src: d.src,
            svgMarkup: d.svgMarkup,
            renderMode: d.renderMode,
            aspectRatio: d.aspectRatio,
          })) ?? [],
        })) ?? [],
      })) ?? [],
      revisionBlocks: s.revisionNotes?.map((r) => ({
        id: r.id,
        unit: r.unit,
        heading: r.heading,
        bullets: r.bullets,
        formulas: r.formulas,
      })) ?? [],
      isCurated: s.isCurated ?? false,
    }))

    return NextResponse.json({
      success: true,
      count: frontendFormat.length,
      subjects: frontendFormat,
    })
  } catch (error) {
    console.error('Export API error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to export subjects' },
      { status: 500 }
    )
  }
}