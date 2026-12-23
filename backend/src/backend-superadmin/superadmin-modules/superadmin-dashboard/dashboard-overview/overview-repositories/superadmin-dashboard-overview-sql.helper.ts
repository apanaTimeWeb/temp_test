// RESPONSIBILITY: Parameterized read-only SQL builders for dashboard-overview snapshot queries (Rule 75 <= 120L).
// FLOW: SuperadminDashboardOverviewReadRepository -> superadmin-dashboard-overview-sql.helper.ts -> PostgreSQL

export const ACTIVE_SESSION_COUNT_SQL = `
  SELECT count(*)::int AS active
  FROM public.user_sessions
  WHERE deleted_at IS NULL AND UPPER(COALESCE(status, '')) = 'ACTIVE'
    AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > NOW())
`.trim();

export const OPEN_TICKET_STATUSES_SQL = `('open', 'in progress', 'in-progress', 'reopened', 'escalated')`;

export const RECENT_LIBRARIES_SQL = (libFilter: string) => `
  SELECT l.id::text AS id, l.name, l.owner_name, l.city, l.status, l.created_at, p.name AS plan_name,
         (SELECT count(*)::int FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL) AS branch_count,
         COALESCE((SELECT SUM(COALESCE(b.capacity, 0))::int FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL), 0) AS total_seats,
         (SELECT count(*)::int FROM public.admin_members m WHERE m.library_id = l.id AND m.deleted_at IS NULL) AS student_count,
         (SELECT count(*)::int FROM public.admin_seats st WHERE st.library_id = l.id AND st.deleted_at IS NULL) AS configured_seats
  FROM public.libraries l
  LEFT JOIN LATERAL (
    SELECT s.plan_id FROM public.superadmin_saas_subscriptions s
    WHERE s.library_id = l.id AND s.deleted_at IS NULL AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED')
    ORDER BY s.updated_at DESC, s.id DESC LIMIT 1
  ) sub ON TRUE
  LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
  WHERE l.deleted_at IS NULL ${libFilter}
  ORDER BY l.created_at DESC, l.id DESC LIMIT 10
`.trim();

export const RECENT_BRANCHES_SQL = (branchFilter: string) => `
  SELECT b.id::text AS id, b.library_id::text AS library_id, b.name, b.city, b.capacity, b.status, b.created_at, l.name AS library_name,
         (SELECT count(*)::int FROM public.admin_seats st WHERE st.branch_id = b.id AND st.deleted_at IS NULL) AS configured_seats,
         mgr.manager_name,
         mgr.manager_scope
  FROM public.branches b
  LEFT JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
  LEFT JOIN LATERAL (
    SELECT manager_name, manager_scope FROM (
      SELECT 1 AS ord, COALESCE(u.display_name, u.email) AS manager_name, 'branch' AS manager_scope, bma.starts_at AS sort_at
      FROM public.branch_manager_assignments bma
      JOIN public.users u ON u.id = bma.user_id AND u.deleted_at IS NULL
      WHERE bma.branch_id = b.id AND bma.deleted_at IS NULL AND (bma.ends_at IS NULL OR bma.ends_at > NOW())
      UNION ALL
      SELECT 2 AS ord, stf.name AS manager_name, 'branch' AS manager_scope, stf.updated_at AS sort_at
      FROM public.admin_staff stf
      WHERE stf.branch_id = b.id AND stf.deleted_at IS NULL
        AND LOWER(COALESCE(stf.role_label, '')) LIKE '%manager%'
        AND UPPER(COALESCE(stf.status::text, 'ACTIVE')) = 'ACTIVE'
      UNION ALL
      SELECT (CASE WHEN rua.branch_ref_id = b.id THEN 3 ELSE 4 END) AS ord,
             COALESCE(u.display_name, u.email) AS manager_name,
             (CASE WHEN rua.branch_ref_id = b.id THEN 'branch' ELSE 'library' END) AS manager_scope,
             rua.created_at AS sort_at
      FROM public.role_user_assignments rua
      JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
      JOIN public.users u ON u.id = rua.user_id AND u.deleted_at IS NULL
      WHERE rua.library_id = b.library_id AND rua.deleted_at IS NULL
        AND LOWER(r.name) = 'manager'
        AND (rua.branch_ref_id = b.id OR rua.branch_ref_id IS NULL)
        AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
    ) cand ORDER BY ord ASC, sort_at DESC LIMIT 1
  ) mgr ON TRUE
  WHERE b.deleted_at IS NULL ${branchFilter}
  ORDER BY b.created_at DESC, b.id DESC LIMIT 10
`.trim();

export const RECENT_LOGINS_SQL = (loginAndSql: string) => `
  SELECT ula.id::text AS id, u.email, u.display_name, role_info.role_name,
         ula.ip_address::text AS ip_address, ula.device, ula.browser,
         (SELECT l.name FROM public.role_user_assignments rua JOIN public.libraries l ON l.id = rua.library_id WHERE rua.user_id = u.id AND rua.deleted_at IS NULL AND l.deleted_at IS NULL ORDER BY rua.created_at DESC LIMIT 1) AS library_name,
         ula.status, ula.created_at
  FROM public.user_login_attempts ula
  LEFT JOIN public.users u ON u.id = ula.user_id
  LEFT JOIN LATERAL (
    SELECT r.name AS role_name FROM public.role_user_assignments rua
    JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
    WHERE rua.user_id = u.id AND rua.deleted_at IS NULL AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
    ORDER BY (CASE WHEN rua.library_id IS NULL THEN 0 ELSE 1 END) ASC, rua.created_at DESC LIMIT 1
  ) role_info ON TRUE
  WHERE TRUE ${loginAndSql} ORDER BY ula.created_at DESC, ula.id DESC LIMIT 10
`.trim();

export const SUPERADMIN_AUDIT_SQL = (sinceClause: string) => `
  SELECT a.id::text AS id, a.actor_id::text AS actor_id,
         UPPER(COALESCE(r.name, NULLIF(BTRIM(a.actor_role), ''), 'SUPERADMIN')) AS actor_role,
         a.operation, a.outcome, a.ip_address, a.occurred_at
  FROM public.audit_logs a
  LEFT JOIN public.roles r ON r.id::text = REPLACE(COALESCE(a.actor_role, ''), 'role.', '') AND r.deleted_at IS NULL
  WHERE (UPPER(COALESCE(a.actor_role, '')) LIKE '%SUPER%' OR LOWER(COALESCE(r.name, '')) = 'superadmin')
    AND a.operation NOT IN ('AUTH.SIGN_IN.SESSION_CREATED', 'AUTH.SIGN_IN.SESSION_REVOKED', 'AUTH.SIGN_IN.SESSION_REFRESHED')
    ${sinceClause}
  ORDER BY a.occurred_at DESC, a.id DESC LIMIT 12
`.trim();

export const PLATFORM_AUDIT_SQL = (sinceClause: string) => `
  SELECT a.id::text AS id, a.actor_id::text AS actor_id,
         UPPER(COALESCE(r.name, NULLIF(BTRIM(a.actor_role), ''), 'SYSTEM')) AS actor_role,
         a.operation, a.outcome, a.ip_address, a.occurred_at
  FROM public.audit_logs a
  LEFT JOIN public.roles r ON r.id::text = REPLACE(COALESCE(a.actor_role, ''), 'role.', '') AND r.deleted_at IS NULL
  WHERE a.operation <> 'AUTH.SIGN_IN.SESSION_REFRESHED' ${sinceClause}
  ORDER BY a.occurred_at DESC, a.id DESC LIMIT 15
`.trim();

export const LATEST_BACKUP_SQL = `
  SELECT created_at, size_bytes, verification_status FROM (
    SELECT created_at, size_bytes, COALESCE(verification_status, 'VERIFIED') AS verification_status
    FROM public.superadmin_backup_snapshots WHERE deleted_at IS NULL
    UNION ALL
    SELECT updated_at AS created_at, size_bytes, COALESCE(verification_status, last_run_status, status) AS verification_status
    FROM public.superadmin_backup_operations_records WHERE deleted_at IS NULL AND size_bytes IS NOT NULL
  ) b ORDER BY created_at DESC LIMIT 1
`.trim();
