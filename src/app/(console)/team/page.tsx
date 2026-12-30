'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { PermissionGate } from '@/components/permission-gate'
import { useToast } from '@/components/toast-provider'
import { UploadDropzone } from '@/components/upload-dropzone'
import { ApiClientError, apiFetch, uploadFileToR2 } from '@/lib/api-client'
import type { AdminTeamMember } from '@/lib/api-types'

interface DraftMember {
  slug: string
  name: string
  role: string
  craft: string
  ownership: string
  bio: string
  photoUrl: string
  photoStorageKey: string | null
  initials: string
  tier: 'core' | 'operations'
  github: string
  linkedin: string
  x: string
  website: string
  isActive: boolean
}

function emptyDraft(): DraftMember {
  return {
    slug: '',
    name: '',
    role: '',
    craft: 'Developer',
    ownership: '',
    bio: '',
    photoUrl: '',
    photoStorageKey: null,
    initials: '',
    tier: 'core',
    github: '',
    linkedin: '',
    x: '',
    website: '',
    isActive: true,
  }
}

function deriveSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'LO'
  if (parts.length === 1) return (parts[0]?.slice(0, 2) ?? 'LO').toUpperCase()
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase()
}

export default function TeamAdminPage() {
  return (
    <PermissionGate anyOf={['roster.manage']}>
      <TeamAdminInner />
    </PermissionGate>
  )
}

function TeamAdminInner() {
  const { pushToast } = useToast()
  const [members, setMembers] = useState<AdminTeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | 'new'>('new')
  const [draft, setDraft] = useState<DraftMember>(emptyDraft())
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const loadTeam = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiFetch<{ members: AdminTeamMember[] }>('/admin/team')
      setMembers(data.members)
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Failed to load team', 'error')
    } finally {
      setLoading(false)
    }
  }, [pushToast])

  useEffect(() => {
    void loadTeam()
  }, [loadTeam])

  function selectForEdit(member: AdminTeamMember) {
    setEditingId(member.id)
    setDraft({
      slug: member.slug,
      name: member.name,
      role: member.role,
      craft: member.craft,
      ownership: member.ownership,
      bio: member.bio,
      photoUrl: member.photoUrl ?? '',
      photoStorageKey: member.photoStorageKey ?? null,
      initials: member.initials,
      tier: member.tier,
      github: member.links.github ?? '',
      linkedin: member.links.linkedin ?? '',
      x: member.links.x ?? '',
      website: member.links.website ?? '',
      isActive: member.isActive,
    })
  }

  function startNew() {
    setEditingId('new')
    setDraft(emptyDraft())
  }

  async function handleUploadPortrait(file: File) {
    setUploading(true)
    try {
      const res = await uploadFileToR2(file, 'diagram', 'team')
      setDraft((prev) => ({
        ...prev,
        photoUrl: res.publicUrl,
        photoStorageKey: res.storageKey,
      }))
      pushToast('Portrait uploaded — click Save Member', 'success')
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Upload failed', 'error')
    } finally {
      setUploading(false)
    }
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        slug: (draft.slug.trim() || deriveSlug(draft.name)),
        name: draft.name.trim(),
        role: draft.role.trim(),
        craft: draft.craft.trim() || 'Builder',
        ownership: draft.ownership.trim(),
        bio: draft.bio.trim(),
        photoUrl: draft.photoUrl.trim() || null,
        photoStorageKey: draft.photoStorageKey,
        initials: (draft.initials.trim() || deriveInitials(draft.name)).slice(0, 4).toUpperCase(),
        tier: draft.tier,
        links: {
          github: draft.github.trim() || null,
          linkedin: draft.linkedin.trim() || null,
          x: draft.x.trim() || null,
          website: draft.website.trim() || null,
        },
        sortOrder: editingId === 'new' ? members.length : undefined,
        isActive: draft.isActive,
      }

      if (editingId === 'new') {
        await apiFetch('/admin/team', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        pushToast('Team member added & /about refreshed', 'success')
        startNew()
      } else {
        await apiFetch(`/admin/team/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        pushToast('Team member updated & /about refreshed', 'success')
      }
      await loadTeam()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive(member: AdminTeamMember) {
    try {
      await apiFetch(`/admin/team/${member.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !member.isActive }),
      })
      pushToast(member.isActive ? 'Hidden from /about' : 'Visible on /about', 'success')
      await loadTeam()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Toggle failed', 'error')
    }
  }

  async function handleDelete(member: AdminTeamMember) {
    try {
      await apiFetch(`/admin/team/${member.id}`, { method: 'DELETE' })
      if (editingId === member.id) startNew()
      pushToast(`Removed ${member.name}`, 'success')
      await loadTeam()
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Delete failed', 'error')
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= members.length) return
    const next = [...members]
    const current = next[index]
    const swapped = next[target]
    if (!current || !swapped) return
    next[index] = swapped
    next[target] = current
    setMembers(next)
    try {
      await apiFetch('/admin/team/reorder', {
        method: 'PUT',
        body: JSON.stringify({ ids: next.map((m) => m.id) }),
      })
      pushToast('Team order updated', 'success')
    } catch (err) {
      pushToast(err instanceof ApiClientError ? err.message : 'Reorder failed', 'error')
      await loadTeam()
    }
  }

  const mainSiteUrl = process.env.NEXT_PUBLIC_MAIN_SITE_URL || 'http://localhost:3000'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--lo-text)]">Team Roster</h1>
          <p className="mt-0.5 text-xs text-[var(--lo-muted)]">
            Manage developers, portraits, bios, and profile links shown on{' '}
            <a
              href={`${mainSiteUrl}/about#team`}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--lo-accent)] underline underline-offset-2"
            >
              /about#team
            </a>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3 text-xs font-semibold text-[#100D0B]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Member
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_1fr] lg:items-start">
        {/* Roster List */}
        <div className="lo-card divide-y divide-[var(--lo-border)] rounded-xl">
          {loading ? (
            <div className="flex items-center justify-center p-10 text-xs text-[var(--lo-muted)]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading team...
            </div>
          ) : members.length === 0 ? (
            <p className="p-8 text-center text-xs text-[var(--lo-muted)]">
              No team members yet. Add your first builder on the right.
            </p>
          ) : (
            members.map((member, idx) => (
              <div
                key={member.id}
                className={`flex items-center gap-3 p-4 transition-colors ${
                  editingId === member.id ? 'bg-[var(--lo-accent-soft)]' : ''
                }`}
              >
                {member.photoUrl ? (
                  <img
                    src={member.photoUrl}
                    alt={member.name}
                    className="h-12 w-12 shrink-0 rounded-lg border border-[var(--lo-border)] object-cover object-top"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--lo-border)] bg-[var(--lo-elevated)] font-mono text-xs font-semibold text-[var(--lo-accent)]">
                    {member.initials}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => selectForEdit(member)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-semibold text-[var(--lo-text)]">
                      {member.name}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-[var(--lo-accent)]">
                      {member.craft}
                    </span>
                    {!member.isActive ? (
                      <span className="font-mono text-[10px] uppercase text-[var(--lo-muted)]">
                        Hidden
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate text-xs text-[var(--lo-muted)]">{member.role}</p>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    aria-label="Move up"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--lo-border)] text-[var(--lo-muted)] hover:text-[var(--lo-text)] disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === members.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    aria-label="Move down"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--lo-border)] text-[var(--lo-muted)] hover:text-[var(--lo-text)] disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleActive(member)}
                    aria-label={member.isActive ? 'Hide member' : 'Show member'}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--lo-border)] text-[var(--lo-muted)] hover:text-[var(--lo-text)]"
                  >
                    {member.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(member)}
                    aria-label="Delete member"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--lo-coral)]/30 text-[var(--lo-coral)] hover:bg-[var(--lo-coral-soft)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Create / Edit Form */}
        <form onSubmit={handleSave} className="lo-card space-y-3 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--lo-text)]">
              {editingId === 'new' ? 'Add Team Member' : `Edit ${draft.name || 'Member'}`}
            </h2>
            <label className="flex items-center gap-1.5 text-xs text-[var(--lo-muted)]">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(e) => setDraft((p) => ({ ...p, isActive: e.target.checked }))}
              />
              Visible on site
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              value={draft.name}
              onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
              placeholder="Full name"
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={draft.slug}
              onChange={(e) => setDraft((p) => ({ ...p, slug: e.target.value }))}
              placeholder="slug (auto from name)"
              className="lo-input rounded-lg px-2.5 py-1.5 font-mono text-xs"
            />
          </div>

          <input
            required
            value={draft.role}
            onChange={(e) => setDraft((p) => ({ ...p, role: e.target.value }))}
            placeholder="Role (e.g. Founder · Full-Stack Developer)"
            className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
          />

          <div className="grid grid-cols-3 gap-2">
            <input
              value={draft.craft}
              onChange={(e) => setDraft((p) => ({ ...p, craft: e.target.value }))}
              placeholder="Chip label"
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={draft.initials}
              maxLength={4}
              onChange={(e) => setDraft((p) => ({ ...p, initials: e.target.value }))}
              placeholder="Initials"
              className="lo-input rounded-lg px-2.5 py-1.5 font-mono text-xs uppercase"
            />
            <select
              value={draft.tier}
              onChange={(e) => setDraft((p) => ({ ...p, tier: e.target.value as 'core' | 'operations' }))}
              className="lo-input rounded-lg px-2 py-1.5 text-xs"
            >
              <option value="core">Core</option>
              <option value="operations">Operations</option>
            </select>
          </div>

          <textarea
            rows={2}
            value={draft.ownership}
            onChange={(e) => setDraft((p) => ({ ...p, ownership: e.target.value }))}
            placeholder="Ownership line (shown on card)..."
            className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
          />

          <textarea
            rows={2}
            value={draft.bio}
            onChange={(e) => setDraft((p) => ({ ...p, bio: e.target.value }))}
            placeholder="Short bio (used in JSON-LD & profile)..."
            className="lo-input w-full rounded-lg px-2.5 py-1.5 text-xs"
          />

          {/* Portrait Upload */}
          <div className="space-y-2 border-t border-[var(--lo-border)] pt-3">
            <p className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--lo-muted)]">
              Portrait Photo
            </p>
            <div className="flex items-center gap-3">
              {draft.photoUrl ? (
                <img
                  src={draft.photoUrl}
                  alt={draft.name || 'Portrait preview'}
                  className="h-14 w-14 shrink-0 rounded-lg border border-[var(--lo-border)] object-cover object-top"
                />
              ) : null}
              <input
                value={draft.photoUrl}
                onChange={(e) => setDraft((p) => ({ ...p, photoUrl: e.target.value }))}
                placeholder="Photo URL (or drop / paste below)"
                className="lo-input min-w-0 flex-1 rounded-lg px-2.5 py-1.5 text-xs"
              />
            </div>
            <UploadDropzone
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading}
              label={uploading ? 'Uploading portrait...' : 'Upload portrait (PNG/JPG/WEBP)'}
              hint="Click, drag & drop, or focus & press Ctrl+V"
              onFiles={(files) => {
                const file = files[0]
                if (file) void handleUploadPortrait(file)
              }}
            />
          </div>

          {/* Profile Links */}
          <div className="grid grid-cols-1 gap-2 border-t border-[var(--lo-border)] pt-3 sm:grid-cols-2">
            <input
              value={draft.github}
              onChange={(e) => setDraft((p) => ({ ...p, github: e.target.value }))}
              placeholder="GitHub URL"
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={draft.linkedin}
              onChange={(e) => setDraft((p) => ({ ...p, linkedin: e.target.value }))}
              placeholder="LinkedIn URL"
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={draft.x}
              onChange={(e) => setDraft((p) => ({ ...p, x: e.target.value }))}
              placeholder="X / Twitter URL"
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              value={draft.website}
              onChange={(e) => setDraft((p) => ({ ...p, website: e.target.value }))}
              placeholder="Website URL"
              className="lo-input rounded-lg px-2.5 py-1.5 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            {editingId !== 'new' ? (
              <button
                type="button"
                onClick={startNew}
                className="h-8 rounded-lg border border-[var(--lo-border)] px-3 text-xs text-[var(--lo-muted)]"
              >
                Cancel
              </button>
            ) : null}
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--lo-accent)] px-3.5 text-xs font-semibold text-[#100D0B] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : editingId === 'new' ? 'Add Member' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
