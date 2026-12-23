// RESPONSIBILITY: Canonical read/filter SQL fragments for security-active-sessions over authoritative public.user_sessions.
// FLOW: helpers / read repository -> superadmin-security-active-sessions-sql.ts

export const ACTIVE_SESSION_SELECT_COLUMNS = `
  us.id::text AS session_id,
  us.user_id::text AS actor_id,
  COALESCE(NULLIF(BTRIM(us.ip_address::text), ''), 'Unknown') AS ip_address,
  COALESCE(NULLIF(BTRIM(CONCAT_WS(' / ', NULLIF(us.device, ''), NULLIF(us.browser, ''))), ''), 'Unknown') AS user_agent,
  UPPER(COALESCE(us.status, 'ACTIVE')) AS status,
  COALESCE(us.started_at, us.created_at) AS created_at,
  us.location,
  role_info.role_name AS role,
  COALESCE(NULLIF(BTRIM(u.display_name), ''), u.email) AS user_label
`.trim();

export const ACTIVE_SESSION_FROM_SQL = `
  public.user_sessions us
  LEFT JOIN public.users u ON u.id = us.user_id AND u.deleted_at IS NULL
  LEFT JOIN LATERAL (
    SELECT r.name AS role_name
    FROM public.role_user_assignments rua
    INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
    WHERE rua.user_id = us.user_id
      AND rua.deleted_at IS NULL
      AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
    ORDER BY (CASE WHEN rua.library_id IS NULL THEN 0 ELSE 1 END) ASC, rua.created_at DESC
    LIMIT 1
  ) role_info ON TRUE
`.trim();

export const ACTIVE_SESSION_PREDICATE_SQL =
  `us.deleted_at IS NULL AND UPPER(COALESCE(us.status, '')) = 'ACTIVE' AND us.revoked_at IS NULL AND (us.expires_at IS NULL OR us.expires_at > NOW())`;

export const SUPERADMIN_SCOPE_SQL = `(
  LOWER(COALESCE(role_info.role_name, '')) LIKE '%super%'
  OR LOWER(COALESCE(u.display_name, '')) LIKE '%super%'
  OR LOWER(COALESCE(u.email, '')) LIKE '%super%'
)`;
