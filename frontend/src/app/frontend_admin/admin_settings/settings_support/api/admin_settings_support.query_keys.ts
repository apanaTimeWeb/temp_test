import { getCurrentUser } from '@/lib/auth';

export interface AdminSettingsSupportQueryScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export function readAdminSupportQueryScope(branchId?: string | null): AdminSettingsSupportQueryScope {
  const user = getCurrentUser?.('admin') ?? null;
  return {
    role: typeof user?.role === 'string' && user.role ? user.role : 'admin',
    libraryId: typeof user?.tenantId === 'string' ? user.tenantId : null,
    branchId: branchId ?? 'all',
    userId: typeof user?.id === 'string' ? user.id : null,
  };
}

export function buildSettingsSupportScopeKey(scope?: AdminSettingsSupportQueryScope): string {
  return [
    scope?.role ?? 'admin',
    scope?.libraryId ?? '',
    scope?.branchId ?? 'all',
    scope?.userId ?? '',
  ].join('|');
}

function normalizeScope(scope?: AdminSettingsSupportQueryScope) {
  return {
    role: scope?.role ?? 'admin',
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
    userId: scope?.userId ?? null,
  };
}

export const ADMIN_SETTINGS_SUPPORT_QUERY_KEYS = {
  all: ['admin', 'settings', 'support'] as const,
  lists: () => [...ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.all, 'list'] as const,
  list: (scope?: AdminSettingsSupportQueryScope) =>
    [...ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.lists(), normalizeScope(scope)] as const,
  detailsRoot: () => [...ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string, scope?: AdminSettingsSupportQueryScope) =>
    [...ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.detailsRoot(), id, normalizeScope(scope)] as const,
  announcementsRoot: () => [...ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.all, 'announcements'] as const,
  announcements: (scope?: AdminSettingsSupportQueryScope) =>
    [...ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.announcementsRoot(), normalizeScope(scope)] as const,
} as const;
