// RESPONSIBILITY: Pure domain helpers for navigation-shell tone normalization and pagination metadata.
import type {
  NavigationShellAlertTone,
  NavigationShellDensity,
  NavigationShellPaginationMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-dto/superadmin-navigation-shell.dto.js';

export function normalizeAlertTone(raw: unknown): NavigationShellAlertTone {
  return raw === 'success' || raw === 'danger' || raw === 'warning' || raw === 'primary' ? raw : 'primary';
}

export function normalizeShellDensity(raw: unknown): NavigationShellDensity {
  return raw === 'compact' ? 'compact' : 'comfortable';
}

export function buildAlertsPaginationMeta(total: number, page: number, limit: number): NavigationShellPaginationMeta {
  const safeTotal = Math.max(0, total);
  const totalPages = Math.max(1, Math.ceil(safeTotal / limit));
  return {
    total: safeTotal,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}
