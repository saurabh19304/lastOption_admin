import type { AdminPermission, AdminUser } from './api-types'

export function hasPermission(
  user: Pick<AdminUser, 'role' | 'permissions'>,
  key: AdminPermission,
): boolean {
  return user.role === 'founder' || user.permissions.includes(key)
}

export function hasAnyPermission(
  user: Pick<AdminUser, 'role' | 'permissions'>,
  keys: readonly AdminPermission[],
): boolean {
  if (user.role === 'founder') return true
  return keys.some((key) => user.permissions.includes(key))
}

export function getDefaultRouteForUser(
  user: Pick<AdminUser, 'role' | 'permissions'>,
): string {
  if (hasPermission(user, 'overview.view')) return '/'
  if (hasPermission(user, 'subjects.read')) return '/subjects'
  if (hasAnyPermission(user, ['listings.manage', 'timetable.manage'])) return '/listings'
  if (hasPermission(user, 'import.run')) return '/import'
  if (hasPermission(user, 'media.read')) return '/media'
  if (hasPermission(user, 'roster.manage')) return '/team'
  if (hasPermission(user, 'feedback.read')) return '/feedback'
  if (hasAnyPermission(user, ['ops.audit', 'ops.revalidate'])) return '/ops'
  if (hasPermission(user, 'access.manage')) return '/access'
  return '/account'
}
