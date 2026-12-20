// RESPONSIBILITY: Concern-wise SQL read helper for security account users directory projection (shared core identity tables + lock/elevation tables).
// FLOW: SuperadminUsersRolesPermissionsWriteRepository.listUsersPaginatedAsync -> superadmin-users-roles-permissions-users-read.helpers.ts -> PostgreSQL

import type { DataSource } from 'typeorm';

import {
  escapeRolesLikePattern,
  mapRolesPgError,
  type SecurityUsersKpiSummary,
  type SecurityUsersListFilters,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.helpers.js';

export async function querySecurityUsersPaginated(
  ds: DataSource,
  filters: SecurityUsersListFilters,
): Promise<{
  items: Record<string, unknown>[];
  total: number;
  page: number;
  limit: number;
  summary: SecurityUsersKpiSummary;
}> {
  const conditions: string[] = ['u.deleted_at IS NULL'];
  const params: unknown[] = [];
  const search = filters.search?.trim();
  if (search) {
    params.push(`%${escapeRolesLikePattern(search)}%`);
    const p = `$${params.length}`;
    conditions.push(`(u.display_name ILIKE ${p} ESCAPE '\\' OR u.email ILIKE ${p} ESCAPE '\\' OR COALESCE(u.username, '') ILIKE ${p} ESCAPE '\\' OR COALESCE(u.phone, '') ILIKE ${p} ESCAPE '\\')`);
  }
  const isLockedSql = `(UPPER(COALESCE(u.status, '')) IN ('LOCKED', 'SUSPENDED') OR COALESCE(l.locked, false) = true)`;
  if (filters.status === 'locked') conditions.push(isLockedSql);
  else if (filters.status === 'active') conditions.push(`NOT ${isLockedSql}`);

  const whereClause = conditions.join(' AND ');
  const page = Math.min(10000, Math.max(1, filters.page));
  const limit = Math.max(1, Math.min(200, filters.limit));
  const offset = (page - 1) * limit;
  const queryParams = [...params, limit, offset];
  const limitParam = `$${params.length + 1}`;
  const offsetParam = `$${params.length + 2}`;

  try {
    const [summaryRows, rows] = await Promise.all([
      ds.query(
        `SELECT COUNT(*)::int AS total_accounts,
           COUNT(*) FILTER (WHERE ${isLockedSql})::int AS locked_accounts,
           COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM public.user_mfa_enrollments mfa WHERE mfa.user_id = u.id AND mfa.deleted_at IS NULL AND UPPER(COALESCE(mfa.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED')))::int AS mfa_enabled_count
         FROM public.users u LEFT JOIN public.superadmin_security_account_locks l ON l.user_id = u.id::text WHERE u.deleted_at IS NULL`,
      ) as Promise<Array<{ total_accounts: number; locked_accounts: number; mfa_enabled_count: number }>>,
      ds.query(
        `SELECT u.id::text AS id, u.display_name AS name, u.email, COALESCE(u.username, '') AS username, COALESCE(u.phone, '') AS phone, u.status, u.updated_at,
           COUNT(*) OVER()::int AS filtered_total,
           role_info.role_id, role_info.role_name, role_info.role_category, role_info.library_id, role_info.library_name,
           ${isLockedSql} AS is_locked, l.reason AS lock_reason, e.elevated_role AS elevation_role, e.expires_at AS elevation_expires_at, e.justification AS elevation_justification,
           EXISTS (SELECT 1 FROM public.user_mfa_enrollments mfa WHERE mfa.user_id = u.id AND mfa.deleted_at IS NULL AND UPPER(COALESCE(mfa.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED')) AS mfa_enabled,
           COALESCE((SELECT json_agg(json_build_object('sessionId', s.id::text, 'device', s.device, 'ip', 'Verified IP', 'browser', s.device, 'location', 'Session Active', 'startedAt', to_char(COALESCE(s.started_at, s.created_at), 'YYYY-MM-DD HH24:MI'), 'isCurrent', false) ORDER BY s.last_seen_at DESC, s.id ASC) FROM public.user_sessions s WHERE s.user_id = u.id AND s.deleted_at IS NULL AND s.revoked_at IS NULL AND UPPER(COALESCE(s.status, 'ACTIVE')) = 'ACTIVE'), '[]'::json) AS active_sessions,
           COALESCE((SELECT json_agg(la_row) FROM (SELECT json_build_object('id', la.id::text, 'timestamp', to_char(la.occurred_at, 'YYYY-MM-DD HH24:MI'), 'ip', COALESCE(host(la.ip_address), 'Internal Audit'), 'device', COALESCE(la.device, 'Console'), 'browser', COALESCE(la.browser, 'Web'), 'status', CASE WHEN UPPER(la.status) = 'SUCCESS' THEN 'SUCCESS' ELSE 'FAILED' END, 'failureReason', la.failure_reason) AS la_row FROM public.user_login_attempts la WHERE la.user_id = u.id ORDER BY la.occurred_at DESC, la.id DESC LIMIT 10) recent_la), '[]'::json) AS login_history
         FROM public.users u
         LEFT JOIN LATERAL (SELECT r.id::text AS role_id, r.name AS role_name, r.role_category, lib.id::text AS library_id, lib.name AS library_name FROM public.role_user_assignments rua JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL LEFT JOIN public.libraries lib ON lib.id = rua.library_id AND lib.deleted_at IS NULL WHERE rua.user_id = u.id AND rua.deleted_at IS NULL ORDER BY rua.created_at DESC, rua.id ASC LIMIT 1) role_info ON TRUE
         LEFT JOIN public.superadmin_security_account_locks l ON l.user_id = u.id::text
         LEFT JOIN public.superadmin_security_account_elevations e ON e.user_id = u.id::text
         WHERE ${whereClause} ORDER BY u.updated_at DESC, u.id ASC LIMIT ${limitParam} OFFSET ${offsetParam}`,
        queryParams,
      ) as Promise<Array<Record<string, unknown>>>,
    ]);
    const s = summaryRows[0];
    const items = rows.map((row) => {
      const rawExp = row.elevation_expires_at;
      const expiresAt = rawExp instanceof Date ? rawExp.toISOString() : typeof rawExp === 'string' ? rawExp : undefined;
      const activeElev = Boolean(expiresAt && new Date(expiresAt).getTime() > Date.now());
      return {
        id: String(row.id ?? ''), name: String(row.name ?? 'Unknown User'), email: String(row.email ?? ''),
        username: String(row.username ?? ''), phone: String(row.phone ?? ''),
        roleId: String(row.role_id ?? 'user'), roleName: String(row.role_name ?? 'Staff'), role: String(row.role_name ?? 'Staff'),
        roleCategory: row.role_category ? String(row.role_category) : undefined,
        libraryId: row.library_id ? String(row.library_id) : undefined,
        libraryName: row.library_name ? String(row.library_name) : undefined,
        status: row.is_locked ? 'Locked' : 'Active', isLocked: Boolean(row.is_locked),
        mfaEnabled: Boolean(row.mfa_enabled), mfaVerified: Boolean(row.mfa_enabled), twoFactor: Boolean(row.mfa_enabled),
        lastActive: row.updated_at ? new Date(String(row.updated_at)).toISOString().slice(0, 16).replace('T', ' ') : 'Never',
        hasTemporaryPermissions: activeElev,
        temporaryPermissionExpiry: activeElev && expiresAt ? `${expiresAt.slice(0, 10)} (${String(row.elevation_justification ?? 'Temporary elevation')})` : undefined,
        activeSessions: Array.isArray(row.active_sessions) ? row.active_sessions : [],
        loginHistory: Array.isArray(row.login_history) ? row.login_history : [],
      };
    });
    return {
      items, total: rows.length > 0 ? Number(rows[0].filtered_total ?? rows.length) : 0, page, limit,
      summary: { totalAccounts: Number(s?.total_accounts ?? 0), lockedAccounts: Number(s?.locked_accounts ?? 0), mfaEnabledCount: Number(s?.mfa_enabled_count ?? 0) },
    };
  } catch (error) {
    mapRolesPgError(error, 'USERS.ROLES.USERS_QUERY_FAILED');
  }
}
