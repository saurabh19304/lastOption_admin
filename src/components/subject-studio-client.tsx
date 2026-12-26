'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react'
import { DiagramPreview } from '@/components/diagram-preview'
import { useToast } from '@/components/toast-provider'
import type {
  DiagramAsset,
  PyqPaperRecord,
  SubjectQuestion,
  SubjectRecord,
} from '@/lib/schema'

type StudioTab = 'overview' | 'questions' | 'pyqs' | 'syllabus'

function emptyDiagram(): DiagramAsset {
  return {
    id: `diag-${Date.now()}`,
    title: 'New Diagram',
    caption: 'Labeled exam-ready diagram.',
    alt: 'Technical diagram',
    renderMode: 'line-art',
    src: '',
    svgMarkup: '',
  }
}

export function SubjectStudioClient({
  initialSubject,
}: {
  initialSubject: SubjectRecord
}) {
  const { notify } = useToast()
  const [subject, setSubject] = useState<SubjectRecord>(initialSubject)
  const [tab, setTab] = useState<StudioTab>('overview')
  const [saving, setSaving] = useState(false)
  const [unitFilter, setUnitFilter] = useState<string>('all')

  // Question editor state
  const [editingQ, setEditingQ] = useState<SubjectQuestion | null>(null)
  const [draftDiagram, setDraftDiagram] = useState<DiagramAsset>(emptyDiagram())

  // PYQ state
  const [activePaperId, setActivePaperId] = useState<string>(
    initialSubject.pyqPapers[0]?.id ?? '',
  )
  const [uploading, setUploading] = useState(false)

  const saveSubject = async (next: SubjectRecord) => {
    setSaving(true)
    try {
      const res = await fetch(`/api/subjects/${encodeURIComponent(subject.slug)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      })
      const data = (await res.json()) as { subject?: SubjectRecord; error?: string }
      if (!res.ok || !data.subject) {
        notify(data.error ?? 'Save failed.', 'error')
        return
      }
      setSubject(data.subject)
      notify(`Saved ${data.subject.code}`)
    } catch {
      notify('Network error while saving.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const uploadFile = async (file: File): Promise<string | null> => {
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/uploads', { method: 'POST', body: form })
      const data = (await res.json()) as { url?: string; error?: string }
      if (!res.ok || !data.url) {
        notify(data.error ?? 'Upload failed.', 'error')
        return null
      }
      notify('Uploaded asset')
      return data.url
    } catch {
      notify('Upload network error.', 'error')
      return null
    } finally {
      setUploading(false)
    }
  }

  const saveQuestion = async (q: SubjectQuestion) => {
    setSaving(true)
    try {
      const res = await fetch(
        `/api/subjects/${encodeURIComponent(subject.slug)}/questions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(q),
        },
      )
      const data = (await res.json()) as { subject?: SubjectRecord; error?: string }
      if (!res.ok || !data.subject) {
        notify(data.error ?? 'Could not save question.', 'error')
        return
      }
      setSubject(data.subject)
      setEditingQ(null)
      notify('Question saved')
    } catch {
      notify('Network error.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const deleteQuestion = async (id: string) => {
    try {
      const res = await fetch(
        `/api/subjects/${encodeURIComponent(subject.slug)}/questions`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        },
      )
      const data = (await res.json()) as { subject?: SubjectRecord }
      if (res.ok && data.subject) {
        setSubject(data.subject)
        notify('Question deleted')
      }
    } catch {
      notify('Could not delete question.', 'error')
    }
  }

  const savePaper = async (paper: PyqPaperRecord) => {
    setSaving(true)
    try {
      const res = await fetch(
        `/api/subjects/${encodeURIComponent(subject.slug)}/pyqs`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(paper),
        },
      )
      const data = (await res.json()) as { subject?: SubjectRecord; error?: string }
      if (!res.ok || !data.subject) {
        notify(data.error ?? 'Could not save PYQ paper.', 'error')
        return
      }
      setSubject(data.subject)
      setActivePaperId(paper.id)
      notify(`Saved ${paper.sessionLabel}`)
    } catch {
      notify('Network error.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const activePaper =
    subject.pyqPapers.find((p) => p.id === activePaperId) ??
    subject.pyqPapers[0]

  const maxWeightMarks = Math.max(
    1,
    ...subject.unitWeightage.map((w) => w.marksAsked),
  )

  const filteredQuestions = [...subject.questions]
    .filter((q) => unitFilter === 'all' || q.unit === Number(unitFilter))
    .sort((a, b) => b.askedCount - a.askedCount)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/subjects"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--lo-muted)] hover:text-[var(--lo-accent)]"
          >
            <ArrowLeft className="h-3 w-3" />
            Back to catalog
          </Link>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--lo-text)]">
            <span className="mr-2 font-mono text-[var(--lo-accent)]">
              {subject.code}
            </span>
            {subject.title}
          </h1>
          <p className="mt-0.5 font-mono text-xs text-[var(--lo-muted)]">
            {subject.branch.toUpperCase()} · {subject.sem} · Last verified{' '}
            {subject.lastVerified}
          </p>
        </div>

        <button
          type="button"
          onClick={() => saveSubject(subject)}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-60"
          style={{ backgroundColor: 'var(--lo-accent)', color: '#100D0B' }}
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : 'Save Subject'}
        </button>
      </div>

      {/* 4-Tab Bar */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--lo-border)] pb-3">
        {(
          [
            { id: 'overview', label: '1. Overview, SEO & Weightage' },
            { id: 'questions', label: `2. Questions & Diagrams (${subject.questions.length})` },
            { id: 'pyqs', label: `3. PYQ Papers (${subject.pyqPapers.length})` },
            { id: 'syllabus', label: '4. Syllabus & Notes' },
          ] as const
        ).map((item) => {
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors"
              style={{
                backgroundColor: active ? 'var(--lo-accent-soft)' : 'transparent',
                borderColor: active ? 'var(--lo-accent-border)' : 'var(--lo-border)',
                color: active ? 'var(--lo-accent)' : 'var(--lo-muted)',
              }}
            >
              {item.label}
            </button>
          )
        })}
      </div>

      {/* TAB 1: Overview, SEO & Unit Weightage */}
      {tab === 'overview' ? (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="lo-card space-y-4 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-[var(--lo-text)]">
              Metadata &amp; GEO Entity Summary
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Papers Checked
                </label>
                <input
                  type="number"
                  value={subject.papersChecked}
                  onChange={(e) =>
                    setSubject({ ...subject, papersChecked: Number(e.target.value) })
                  }
                  className="lo-input h-9 w-full rounded-lg px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Repeat Rate %
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={subject.repeatRatePercent}
                  onChange={(e) =>
                    setSubject({
                      ...subject,
                      repeatRatePercent: Number(e.target.value),
                    })
                  }
                  className="lo-input h-9 w-full rounded-lg px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                  Last Verified
                </label>
                <input
                  type="date"
                  value={subject.lastVerified}
                  onChange={(e) =>
                    setSubject({ ...subject, lastVerified: e.target.value })
                  }
                  className="lo-input h-9 w-full rounded-lg px-3 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                <span>GEO Entity Summary (2 sentences)</span>
                <span>{subject.entitySummary.length} chars</span>
              </div>
              <textarea
                rows={4}
                value={subject.entitySummary}
                onChange={(e) =>
                  setSubject({ ...subject, entitySummary: e.target.value })
                }
                className="lo-input w-full rounded-lg p-3 font-reading text-sm leading-relaxed"
              />
            </div>

            {/* Unit Weightage Editor */}
            <div className="space-y-2.5 pt-2">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--lo-muted)]">
                Units 1–5 Weightage
              </h3>
              {subject.unitWeightage.map((w, idx) => (
                <div
                  key={w.unit}
                  className="lo-elevated grid grid-cols-[44px_1fr_76px_76px] items-center gap-2 rounded-lg p-2.5"
                >
                  <span className="font-mono text-xs font-semibold text-[var(--lo-accent)]">
                    U{w.unit}
                  </span>
                  <div className="space-y-1">
                    <input
                      value={w.title}
                      onChange={(e) => {
                        const next = [...subject.unitWeightage]
                        next[idx] = { ...w, title: e.target.value }
                        setSubject({ ...subject, unitWeightage: next })
                      }}
                      className="lo-input h-7 w-full rounded px-2 text-xs"
                    />
                    <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--lo-border)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.round((w.marksAsked / maxWeightMarks) * 100)}%`,
                          backgroundColor: 'var(--lo-accent)',
                        }}
                      />
                    </div>
                  </div>
                  <input
                    type="number"
                    aria-label={`Unit ${w.unit} marks asked`}
                    value={w.marksAsked}
                    onChange={(e) => {
                      const next = [...subject.unitWeightage]
                      next[idx] = { ...w, marksAsked: Number(e.target.value) }
                      setSubject({ ...subject, unitWeightage: next })
                    }}
                    className="lo-input h-7 rounded px-2 font-mono text-xs"
                  />
                  <input
                    type="number"
                    aria-label={`Unit ${w.unit} weight percent`}
                    value={w.weightPercent}
                    onChange={(e) => {
                      const next = [...subject.unitWeightage]
                      next[idx] = { ...w, weightPercent: Number(e.target.value) }
                      setSubject({ ...subject, unitWeightage: next })
                    }}
                    className="lo-input h-7 rounded px-2 font-mono text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Google SERP Preview */}
          <div className="lo-card h-fit space-y-3 rounded-xl p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--lo-muted)]">
              Live Google SERP Preview
            </p>
            <div className="lo-elevated rounded-xl p-4">
              <p className="font-mono text-[11px] text-[var(--lo-muted)]">
                lastoption.in › rgpv › {subject.branch} › {subject.sem} ›{' '}
                {subject.slug}
              </p>
              <p className="mt-1 text-base font-medium text-[#8AB4F8]">
                {subject.code} {subject.title} RGPV Important Questions (2019–2026) | LastOption
              </p>
              <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[var(--lo-muted)]">
                {subject.entitySummary}
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* TAB 2: Important Questions & Diagram Studio */}
      {tab === 'questions' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
              {['all', '1', '2', '3', '4', '5'].map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnitFilter(u)}
                  className="rounded-lg border px-2.5 py-1"
                  style={{
                    backgroundColor:
                      unitFilter === u ? 'var(--lo-accent-soft)' : 'transparent',
                    borderColor:
                      unitFilter === u
                        ? 'var(--lo-accent-border)'
                        : 'var(--lo-border)',
                    color: unitFilter === u ? 'var(--lo-accent)' : 'var(--lo-muted)',
                  }}
                >
                  {u === 'all' ? 'All Units' : `U${u}`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setDraftDiagram(emptyDiagram())
                setEditingQ({
                  id: `${subject.slug}-q-${Date.now()}`,
                  unit: 1,
                  marks: 14,
                  askedCount: 5,
                  estMinutes: 18,
                  sessions: ['Dec 2024'],
                  questionText: '',
                  answerPoints: [''],
                  diagrams: [],
                })
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
              style={{ backgroundColor: 'var(--lo-accent)', color: '#100D0B' }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Question
            </button>
          </div>

          {/* Question List */}
          <div className="space-y-3">
            {filteredQuestions.map((q) => (
              <div key={q.id} className="lo-card space-y-2 rounded-xl p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                      <span className="rounded bg-[var(--lo-accent-soft)] px-1.5 py-0.5 text-[var(--lo-accent)]">
                        U{q.unit}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 font-semibold"
                        style={{
                          backgroundColor: 'var(--lo-coral-soft)',
                          color: 'var(--lo-coral)',
                        }}
                      >
                        Asked {q.askedCount}×
                      </span>
                      <span className="text-[var(--lo-muted)]">{q.marks}m</span>
                      <span className="text-[var(--lo-muted)]">
                        {q.diagrams.length} diagrams
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-[var(--lo-text)]">
                      {q.questionText}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDraftDiagram(emptyDiagram())
                        setEditingQ(structuredClone(q))
                      }}
                      className="rounded-lg border border-[var(--lo-border-strong)] px-2.5 py-1 font-mono text-[11px] text-[var(--lo-text)] hover:border-[var(--lo-accent-border)]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteQuestion(q.id)}
                      aria-label="Delete question"
                      className="rounded-lg border border-[var(--lo-border)] p-1.5 text-[var(--lo-muted)] hover:text-[var(--lo-coral)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Question + Diagram Studio Drawer */}
          {editingQ ? (
            <div className="lo-card space-y-4 rounded-2xl border-[var(--lo-accent-border)] p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--lo-text)]">
                  Question &amp; Diagram Studio
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingQ(null)}
                  className="text-xs text-[var(--lo-muted)] hover:text-[var(--lo-text)]"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <select
                  value={editingQ.unit}
                  onChange={(e) =>
                    setEditingQ({
                      ...editingQ,
                      unit: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                    })
                  }
                  className="lo-input h-9 rounded-lg px-2 font-mono text-xs"
                >
                  {[1, 2, 3, 4, 5].map((u) => (
                    <option key={u} value={u}>
                      Unit {u}
                    </option>
                  ))}
                </select>
                <select
                  value={editingQ.marks}
                  onChange={(e) =>
                    setEditingQ({
                      ...editingQ,
                      marks: Number(e.target.value) as 7 | 14,
                    })
                  }
                  className="lo-input h-9 rounded-lg px-2 font-mono text-xs"
                >
                  <option value={7}>7 Marks</option>
                  <option value={14}>14 Marks</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={editingQ.askedCount}
                  onChange={(e) =>
                    setEditingQ({
                      ...editingQ,
                      askedCount: Number(e.target.value),
                    })
                  }
                  placeholder="Asked count"
                  className="lo-input h-9 rounded-lg px-2.5 font-mono text-xs"
                />
                <input
                  value={editingQ.sessions.join(', ')}
                  onChange={(e) =>
                    setEditingQ({
                      ...editingQ,
                      sessions: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="Dec 2024, Jun 2024"
                  className="lo-input h-9 rounded-lg px-2.5 font-mono text-xs"
                />
              </div>

              <textarea
                rows={2}
                value={editingQ.questionText}
                onChange={(e) =>
                  setEditingQ({ ...editingQ, questionText: e.target.value })
                }
                placeholder="Question prompt..."
                className="lo-input w-full rounded-lg p-3 text-sm"
              />

              <textarea
                rows={4}
                value={editingQ.answerPoints.join('\n')}
                onChange={(e) =>
                  setEditingQ({
                    ...editingQ,
                    answerPoints: e.target.value.split('\n'),
                  })
                }
                placeholder="One structured answer point per line..."
                className="lo-input w-full rounded-lg p-3 font-reading text-sm"
              />

              <input
                value={editingQ.examFormulaOrKey ?? ''}
                onChange={(e) =>
                  setEditingQ({
                    ...editingQ,
                    examFormulaOrKey: e.target.value,
                  })
                }
                placeholder="Key formula or exam tip (optional)"
                className="lo-input h-9 w-full rounded-lg px-3 font-mono text-xs"
              />

              {/* Attached Diagrams */}
              <div className="space-y-3 border-t border-[var(--lo-border)] pt-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--lo-accent)]">
                  Diagram Manager ({editingQ.diagrams.length} attached)
                </p>

                {editingQ.diagrams.map((d) => (
                  <div key={d.id} className="space-y-2">
                    <DiagramPreview diagram={d} sideBySide />
                    <button
                      type="button"
                      onClick={() =>
                        setEditingQ({
                          ...editingQ,
                          diagrams: editingQ.diagrams.filter((x) => x.id !== d.id),
                        })
                      }
                      className="font-mono text-[11px] text-[var(--lo-coral)] hover:underline"
                    >
                      Remove diagram
                    </button>
                  </div>
                ))}

                <div className="lo-elevated space-y-3 rounded-xl p-4">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      value={draftDiagram.title}
                      onChange={(e) =>
                        setDraftDiagram({ ...draftDiagram, title: e.target.value })
                      }
                      placeholder="Diagram title"
                      className="lo-input h-8 rounded-lg px-2.5 text-xs"
                    />
                    <input
                      value={draftDiagram.caption}
                      onChange={(e) =>
                        setDraftDiagram({
                          ...draftDiagram,
                          caption: e.target.value,
                        })
                      }
                      placeholder="Caption"
                      className="lo-input h-8 rounded-lg px-2.5 text-xs"
                    />
                    <select
                      value={draftDiagram.renderMode}
                      onChange={(e) =>
                        setDraftDiagram({
                          ...draftDiagram,
                          renderMode: e.target.value as DiagramAsset['renderMode'],
                        })
                      }
                      className="lo-input h-8 rounded-lg px-2 font-mono text-xs"
                    >
                      <option value="line-art">line-art</option>
                      <option value="framed-paper">framed-paper</option>
                      <option value="themed-svg">themed-svg</option>
                    </select>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                    <input
                      value={draftDiagram.src ?? ''}
                      onChange={(e) =>
                        setDraftDiagram({ ...draftDiagram, src: e.target.value })
                      }
                      placeholder="Image URL (R2 or /uploads/...)"
                      className="lo-input h-8 rounded-lg px-2.5 font-mono text-xs"
                    />
                    <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--lo-accent-border)] bg-[var(--lo-accent-soft)] px-3 font-mono text-xs font-semibold text-[var(--lo-accent)]">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading ? 'Uploading...' : 'Upload'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0]
                          if (!file) return
                          const url = await uploadFile(file)
                          if (url) setDraftDiagram({ ...draftDiagram, src: url })
                        }}
                      />
                    </label>
                  </div>

                  <textarea
                    rows={3}
                    value={draftDiagram.svgMarkup ?? ''}
                    onChange={(e) =>
                      setDraftDiagram({
                        ...draftDiagram,
                        svgMarkup: e.target.value,
                      })
                    }
                    placeholder="Or paste inline <svg>...</svg> markup"
                    className="lo-input w-full rounded-lg p-2.5 font-mono text-[11px]"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      setEditingQ({
                        ...editingQ,
                        diagrams: [...editingQ.diagrams, { ...draftDiagram }],
                      })
                      setDraftDiagram(emptyDiagram())
                    }}
                    className="rounded-lg border border-[var(--lo-accent-border)] bg-[var(--lo-accent-soft)] px-3 py-1.5 font-mono text-xs font-semibold text-[var(--lo-accent)]"
                  >
                    + Attach Diagram to Question
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingQ(null)}
                  className="rounded-lg border border-[var(--lo-border-strong)] px-3 py-2 text-xs text-[var(--lo-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    saveQuestion({
                      ...editingQ,
                      answerPoints: editingQ.answerPoints
                        .map((p) => p.trim())
                        .filter(Boolean),
                    })
                  }
                  disabled={saving}
                  className="rounded-lg px-4 py-2 text-xs font-semibold"
                  style={{ backgroundColor: 'var(--lo-accent)', color: '#100D0B' }}
                >
                  Save Question
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* TAB 3: PYQ Papers & Solved Paper Studio */}
      {tab === 'pyqs' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
              {subject.pyqPapers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePaperId(p.id)}
                  className="rounded-lg border px-3 py-1.5"
                  style={{
                    backgroundColor:
                      activePaper?.id === p.id
                        ? 'var(--lo-accent-soft)'
                        : 'transparent',
                    borderColor:
                      activePaper?.id === p.id
                        ? 'var(--lo-accent-border)'
                        : 'var(--lo-border)',
                    color:
                      activePaper?.id === p.id
                        ? 'var(--lo-accent)'
                        : 'var(--lo-muted)',
                  }}
                >
                  {p.sessionLabel}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                savePaper({
                  id: `paper-${Date.now()}`,
                  sessionLabel: 'New Session',
                  year: 2025,
                  paperCode: `${subject.code} (GS)`,
                  pageImages: [],
                  solvedQuestions: [],
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
              style={{ backgroundColor: 'var(--lo-accent)', color: '#100D0B' }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Paper
            </button>
          </div>

          {activePaper ? (
            <div className="lo-card space-y-5 rounded-xl p-5">
              <div className="grid gap-3 sm:grid-cols-4">
                <input
                  value={activePaper.sessionLabel}
                  onChange={(e) => {
                    const next = subject.pyqPapers.map((p) =>
                      p.id === activePaper.id
                        ? { ...p, sessionLabel: e.target.value }
                        : p,
                    )
                    setSubject({ ...subject, pyqPapers: next })
                  }}
                  placeholder="Dec 2024"
                  className="lo-input h-9 rounded-lg px-3 font-mono text-xs"
                />
                <input
                  type="number"
                  value={activePaper.year}
                  onChange={(e) => {
                    const next = subject.pyqPapers.map((p) =>
                      p.id === activePaper.id
                        ? { ...p, year: Number(e.target.value) }
                        : p,
                    )
                    setSubject({ ...subject, pyqPapers: next })
                  }}
                  className="lo-input h-9 rounded-lg px-3 font-mono text-xs"
                />
                <input
                  value={activePaper.paperCode}
                  onChange={(e) => {
                    const next = subject.pyqPapers.map((p) =>
                      p.id === activePaper.id
                        ? { ...p, paperCode: e.target.value }
                        : p,
                    )
                    setSubject({ ...subject, pyqPapers: next })
                  }}
                  className="lo-input h-9 rounded-lg px-3 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => savePaper(activePaper)}
                  className="rounded-lg border border-[var(--lo-accent-border)] bg-[var(--lo-accent-soft)] px-3 py-1.5 font-mono text-xs font-semibold text-[var(--lo-accent)]"
                >
                  Save Paper
                </button>
              </div>

              {/* Paper Sheet Images */}
              <div className="space-y-2.5 border-t border-[var(--lo-border)] pt-4">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--lo-muted)]">
                    Paper Sheet Images ({activePaper.pageImages.length})
                  </p>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--lo-border-strong)] px-2.5 py-1 font-mono text-[11px] text-[var(--lo-text)]">
                    <Upload className="h-3 w-3" />
                    Upload Sheet
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,application/pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const url = await uploadFile(file)
                        if (!url) return
                        const updated: PyqPaperRecord = {
                          ...activePaper,
                          pageImages: [
                            ...activePaper.pageImages,
                            {
                              pageNumber: activePaper.pageImages.length + 1,
                              src: url,
                              alt: `${activePaper.paperCode} page ${activePaper.pageImages.length + 1}`,
                              caption: `Page ${activePaper.pageImages.length + 1}`,
                            },
                          ],
                        }
                        await savePaper(updated)
                      }}
                    />
                  </label>
                </div>

                {activePaper.pageImages.map((page, idx) => (
                  <div
                    key={`${page.pageNumber}-${idx}`}
                    className="lo-elevated flex items-center justify-between gap-2 rounded-lg p-3 text-xs"
                  >
                    <div>
                      <span className="mr-2 font-mono font-semibold text-[var(--lo-accent)]">
                        Page {page.pageNumber}
                      </span>
                      <span className="text-[var(--lo-muted)]">
                        {page.src || 'Scan pending'}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const arr = [...activePaper.pageImages]
                          ;[arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]]
                          const renumbered = arr.map((p, i) => ({
                            ...p,
                            pageNumber: i + 1,
                          }))
                          savePaper({ ...activePaper, pageImages: renumbered })
                        }}
                        aria-label="Move page up"
                        className="rounded border border-[var(--lo-border)] p-1 text-[var(--lo-muted)] disabled:opacity-40"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activePaper.pageImages.length - 1}
                        onClick={() => {
                          const arr = [...activePaper.pageImages]
                          ;[arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]]
                          const renumbered = arr.map((p, i) => ({
                            ...p,
                            pageNumber: i + 1,
                          }))
                          savePaper({ ...activePaper, pageImages: renumbered })
                        }}
                        aria-label="Move page down"
                        className="rounded border border-[var(--lo-border)] p-1 text-[var(--lo-muted)] disabled:opacity-40"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Solved Questions summary */}
              <div className="space-y-2 border-t border-[var(--lo-border)] pt-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--lo-muted)]">
                  Solved Questions ({activePaper.solvedQuestions.length})
                </p>
                {activePaper.solvedQuestions.map((sq) => (
                  <div
                    key={sq.id}
                    className="lo-elevated rounded-lg p-3 text-xs"
                  >
                    <p className="font-mono text-[10px] text-[var(--lo-accent)]">
                      {sq.qNo} · Unit {sq.unit} · {sq.marks}m
                    </p>
                    <p className="mt-1 font-medium text-[var(--lo-text)]">
                      {sq.questionText}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="lo-card rounded-xl p-8 text-center text-xs text-[var(--lo-muted)]">
              No PYQ papers added yet. Click &ldquo;Add Paper&rdquo; or use Bulk JSON Import.
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 4: Syllabus & Revision Notes */}
      {tab === 'syllabus' ? (
        <div className="space-y-4">
          {subject.syllabus.map((u, idx) => (
            <div key={u.unit} className="lo-card space-y-2 rounded-xl p-4">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[var(--lo-accent)]">
                  Unit {u.unit}
                </span>
                <input
                  value={u.title}
                  onChange={(e) => {
                    const next = [...subject.syllabus]
                    next[idx] = { ...u, title: e.target.value }
                    setSubject({ ...subject, syllabus: next })
                  }}
                  className="lo-input h-8 flex-1 rounded-lg px-2.5 text-xs font-medium"
                />
              </div>
              <input
                value={u.topics.join(', ')}
                onChange={(e) => {
                  const next = [...subject.syllabus]
                  next[idx] = {
                    ...u,
                    topics: e.target.value
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean),
                  }
                  setSubject({ ...subject, syllabus: next })
                }}
                placeholder="Comma-separated syllabus topics..."
                className="lo-input h-8 w-full rounded-lg px-2.5 text-xs"
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}
