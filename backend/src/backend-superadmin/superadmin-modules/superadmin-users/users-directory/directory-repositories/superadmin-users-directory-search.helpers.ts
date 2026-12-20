// RESPONSIBILITY: Pure SQL mapping, escaping, audit normalization and error translation helpers for users-directory repository (no DB I/O).
// FLOW: SuperadminUsersDirectorySearchRepository -> superadmin-users-directory-search.helpers.ts

import { isIP } from 'node:net';

import {
  SuperadminUsersDirectoryConflictException,
  SuperadminUsersDirectoryForbiddenException,
  SuperadminUsersDirectoryInternalException,
  SuperadminUsersDirectoryNotFoundException,
  SuperadminUsersDirectoryValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';

import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryActorContext,
  UsersDirectoryKpiSummary,
  UsersDirectoryListQueryFilters,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const USERS_DIRECTORY_COLUMNS = `id::text AS id, display_name, username, email, phone, role, library_id::text AS library_id, branch, two_factor, status, is_temporary_password, last_login_at, updated_at`;

export const USERS_DIRECTORY_SUMMARY_SQL = `SELECT
  COUNT(*)::int AS total_users,
  COUNT(*) FILTER (WHERE status = 'Active')::int AS active_count,
  COUNT(*) FILTER (WHERE status = 'Locked')::int AS locked_count,
  COUNT(*) FILTER (WHERE two_factor = true)::int AS two_factor_count,
  COUNT(*) FILTER (WHERE role = 'SuperAdmin')::int AS super_admin_count
FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL`;

export type TxQueryRunner = { query(sql: string, params?: unknown[]): Promise<unknown> };

export function escapeDirectoryLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function normalizeAuditMeta(actor: UsersDirectoryActorContext): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const actorRole = actor.roleId?.trim() ?? '';
  if (!actorRole) throw new SuperadminUsersDirectoryForbiddenException('USERS.DIRECTORY.ROLE_MISSING');
  const requestId = actor.requestId && UUID_REGEX.test(actor.requestId) ? actor.requestId : null;
  const ipCandidate = actor.ipAddress?.trim() || '';
  const ipAddress = ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

export function mapDirectoryUserRow(row: Record<string, unknown>): SuperadminDirectoryUserRecord {
  const roleRaw = String(row.role ?? 'Admin');
  const role: SuperadminDirectoryUserRecord['role'] =
    roleRaw === 'SuperAdmin' || roleRaw === 'Manager' ? roleRaw : 'Admin';
  const statusRaw = String(row.status ?? 'Active');
  const status: SuperadminDirectoryUserRecord['status'] =
    statusRaw === 'Locked' || statusRaw === 'Suspended' ? statusRaw : 'Active';
  const lastLoginRaw = row.last_login_at;
  const updatedAtRaw = row.updated_at;
  return {
    id: String(row.id ?? ''),
    name: String(row.display_name || row.username || row.email || ''),
    username: String(row.username ?? ''),
    email: String(row.email ?? ''),
    ...(row.phone ? { phone: String(row.phone) } : {}),
    role,
    ...(row.library_id ? { libraryId: String(row.library_id) } : {}),
    branch: String(row.branch ?? 'Platform'),
    twoFactor: Boolean(row.two_factor),
    status,
    ...(row.is_temporary_password ? { isTemporaryPassword: true } : {}),
    ...(lastLoginRaw ? { lastLoginAt: lastLoginRaw instanceof Date ? lastLoginRaw.toISOString() : String(lastLoginRaw) } : {}),
    updatedAt: updatedAtRaw instanceof Date ? updatedAtRaw.toISOString() : String(updatedAtRaw ?? new Date().toISOString()),
  };
}

export function mapDirectorySummaryRow(row?: Record<string, unknown>): UsersDirectoryKpiSummary {
  return Object.freeze({
    totalUsers: Number(row?.total_users ?? 0),
    activeCount: Number(row?.active_count ?? 0),
    lockedCount: Number(row?.locked_count ?? 0),
    twoFactorEnabledCount: Number(row?.two_factor_count ?? 0),
    superAdminCount: Number(row?.super_admin_count ?? 0),
  });
}

export function buildDirectoryWhereClause(filters: UsersDirectoryListQueryFilters): { whereClause: string; params: unknown[] } {
  const conditions: string[] = ['deleted_at IS NULL'];
  const params: unknown[] = [];
  const search = filters.search?.trim();
  if (search) {
    params.push(`%${escapeDirectoryLikePattern(search)}%`);
    const p = `$${params.length}`;
    conditions.push(`(username ILIKE ${p} ESCAPE '\\' OR email ILIKE ${p} ESCAPE '\\' OR display_name ILIKE ${p} ESCAPE '\\' OR branch ILIKE ${p} ESCAPE '\\' OR role ILIKE ${p} ESCAPE '\\' OR COALESCE(phone, '') ILIKE ${p} ESCAPE '\\')`);
  }
  const role = filters.role?.trim();
  if (role && role.toLowerCase() !== 'all') {
    params.push(role);
    conditions.push(`role = $${params.length}`);
  }
  const status = filters.status?.trim();
  if (status && status.toLowerCase() !== 'all') {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }
  if (filters.twoFactor === 'enabled') conditions.push(`two_factor = true`);
  else if (filters.twoFactor === 'disabled') conditions.push(`two_factor = false`);
  const branch = filters.branch?.trim();
  if (branch && branch.toLowerCase() !== 'all') {
    params.push(branch);
    conditions.push(`LOWER(branch) = LOWER($${params.length})`);
  }
  return { whereClause: conditions.join(' AND '), params };
}

export function toUsersTableStatus(status: SuperadminDirectoryUserRecord['status']): 'ACTIVE' | 'LOCKED' | 'SUSPENDED' {
  if (status === 'Active') return 'ACTIVE';
  return status === 'Locked' ? 'LOCKED' : 'SUSPENDED';
}

export function toAdminStaffStatus(status: SuperadminDirectoryUserRecord['status']): 'ACTIVE' | 'SUSPENDED' {
  return status === 'Active' ? 'ACTIVE' : 'SUSPENDED';
}

export function mapDirectoryPgError(error: unknown, fallbackCode: string): never {
  if (
    error instanceof SuperadminUsersDirectoryInternalException ||
    error instanceof SuperadminUsersDirectoryValidationException ||
    error instanceof SuperadminUsersDirectoryConflictException ||
    error instanceof SuperadminUsersDirectoryForbiddenException ||
    error instanceof SuperadminUsersDirectoryNotFoundException
  ) {
    throw error;
  }
  const raw = error as { code?: unknown; driverError?: { code?: unknown } } | null;
  const code = typeof raw === 'object' && raw !== null ? String(raw.code ?? raw.driverError?.code ?? '') : '';
  if (code === '22P02') throw new SuperadminUsersDirectoryValidationException('USERS.DIRECTORY.INVALID_INPUT_FORMAT');
  if (code === '23505') throw new SuperadminUsersDirectoryConflictException('USERS.DIRECTORY.DUPLICATE_USER');
  if (code === '23503') throw new SuperadminUsersDirectoryValidationException('USERS.DIRECTORY.INVALID_REFERENCE');
  throw new SuperadminUsersDirectoryInternalException(fallbackCode);
}
