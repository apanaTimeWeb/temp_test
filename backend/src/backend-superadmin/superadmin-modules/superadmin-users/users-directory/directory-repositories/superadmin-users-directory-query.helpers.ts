// RESPONSIBILITY: Pure SQL query fragments, LIKE escaping, and parameterized WHERE builder for users-directory reads (Rule 75 <= 120L).
// FLOW: SuperadminUsersDirectorySearchRepository -> superadmin-users-directory-query.helpers.ts

import type { UsersDirectoryListQueryFilters } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

export const USERS_DIRECTORY_COLUMNS = `id, display_name, username, email, phone, role, library_id, branch, two_factor, status, is_temporary_password, last_login_at, updated_at`;

export const UNIFIED_USERS_SUBQUERY = `(
  SELECT
    u.id::text AS id,
    COALESCE(NULLIF(BTRIM(u.display_name), ''), NULLIF(BTRIM(dir.display_name), ''), NULLIF(BTRIM(u.username), ''), u.email) AS display_name,
    COALESCE(NULLIF(BTRIM(u.username), ''), NULLIF(BTRIM(dir.username), ''), SPLIT_PART(u.email, '@', 1)) AS username,
    u.email AS email,
    COALESCE(NULLIF(BTRIM(u.phone), ''), NULLIF(BTRIM(dir.phone), '')) AS phone,
    CASE
      WHEN LOWER(COALESCE(role_info.role_name, '')) = 'superadmin' THEN 'SuperAdmin'
      WHEN LOWER(COALESCE(role_info.role_name, '')) = 'manager' THEN 'Manager'
      WHEN LOWER(COALESCE(role_info.role_name, '')) = 'admin' THEN 'Admin'
      WHEN dir.role IN ('SuperAdmin', 'Admin', 'Manager') THEN dir.role
      ELSE 'Admin'
    END AS role,
    COALESCE(role_info.library_id, dir.library_id::text) AS library_id,
    COALESCE(NULLIF(BTRIM(dir.branch), ''), NULLIF(BTRIM(role_info.library_name), ''), 'Platform') AS branch,
    EXISTS (
      SELECT 1 FROM public.user_mfa_enrollments mfa
      WHERE mfa.user_id = u.id AND mfa.deleted_at IS NULL
        AND UPPER(COALESCE(mfa.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED')
    ) AS two_factor,
    CASE
      WHEN UPPER(COALESCE(u.status, '')) = 'LOCKED' OR COALESCE(lk.locked, false) = true THEN 'Locked'
      WHEN UPPER(COALESCE(u.status, '')) = 'SUSPENDED' THEN 'Suspended'
      ELSE 'Active'
    END AS status,
    COALESCE(u.is_temporary_password, false) AS is_temporary_password,
    COALESCE((SELECT MAX(la.occurred_at) FROM public.user_login_attempts la WHERE la.user_id = u.id AND UPPER(la.status) = 'SUCCESS'), dir.last_login_at) AS last_login_at,
    u.updated_at AS updated_at,
    u.deleted_at AS deleted_at
  FROM public.users u
  LEFT JOIN public.superadmin_users_directory_records dir ON dir.id = u.id::text AND dir.deleted_at IS NULL
  LEFT JOIN public.superadmin_security_account_locks lk ON lk.user_id = u.id::text
  LEFT JOIN LATERAL (
    SELECT r.name AS role_name, lib.id::text AS library_id, lib.name AS library_name
    FROM public.role_user_assignments rua
    JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
    LEFT JOIN public.libraries lib ON lib.id = rua.library_id AND lib.deleted_at IS NULL
    WHERE rua.user_id = u.id AND rua.deleted_at IS NULL
      AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
    ORDER BY rua.created_at DESC, rua.id ASC LIMIT 1
  ) role_info ON TRUE
  WHERE u.deleted_at IS NULL
) unified_src`;

export const USERS_DIRECTORY_SUMMARY_SQL = `SELECT
  COUNT(*)::int AS total_users,
  COUNT(*) FILTER (WHERE status = 'Active')::int AS active_count,
  COUNT(*) FILTER (WHERE status = 'Locked')::int AS locked_count,
  COUNT(*) FILTER (WHERE two_factor = true)::int AS two_factor_count,
  COUNT(*) FILTER (WHERE role = 'SuperAdmin')::int AS super_admin_count
FROM ${UNIFIED_USERS_SUBQUERY}`;

export function escapeDirectoryLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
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
