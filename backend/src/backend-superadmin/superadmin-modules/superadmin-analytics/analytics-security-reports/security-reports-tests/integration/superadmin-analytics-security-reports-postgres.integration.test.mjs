// RESPONSIBILITY: Read-only live PostgreSQL parity integration test verifying all analytics-security-reports SQL queries execute cleanly against migrated schema.
// FLOW: node --env-file=.env --test -> superadmin-analytics-security-reports-postgres.integration.test.mjs -> PostgreSQL (BEGIN READ ONLY + ROLLBACK)

import assert from 'node:assert/strict';
import test from 'node:test';

import pg from 'pg';

const { Client } = pg;

const EVENTS_UNION_CTE = `
  WITH unified_events AS (
    SELECT
      ula.id::text AS id,
      ula.occurred_at AS occurred_at,
      COALESCE(ula.ip_address::text, '0.0.0.0') AS ip_address,
      CASE
        WHEN UPPER(ula.status) = 'SUCCESS' THEN 'LOGIN_SUCCESS'
        WHEN UPPER(ula.status) = 'LOCKED' THEN 'ACCOUNT_LOCKED'
        ELSE 'LOGIN_FAILED'
      END AS event_type,
      CASE
        WHEN UPPER(ula.status) = 'LOCKED' THEN 'HIGH'
        WHEN UPPER(ula.status) = 'FAILED' THEN 'MEDIUM'
        ELSE 'LOW'
      END AS severity,
      COALESCE(u.display_name, u.username, 'Unknown User') AS admin_name,
      COALESCE(u.email, '') AS admin_email,
      NULL::uuid AS library_id,
      'Platform Core' AS library_name,
      'CORE' AS library_code,
      NULL::uuid AS branch_id,
      'HQ' AS branch_name,
      'Platform' AS plan_name,
      'ACTIVE' AS tenant_status,
      'N/A' AS payment_status,
      'Platform Network' AS location,
      COALESCE(ula.failure_reason, NULLIF(CONCAT_WS(' / ', ula.browser, ula.device), ''), 'Authentication event') AS details
    FROM public.user_login_attempts ula
    LEFT JOIN public.users u ON u.id = ula.user_id AND u.deleted_at IS NULL
    WHERE ($1::timestamptz IS NULL OR ula.occurred_at >= $1::timestamptz)
      AND ($2::timestamptz IS NULL OR ula.occurred_at <= $2::timestamptz)
    UNION ALL
    SELECT
      al.id::text AS id,
      al.occurred_at AS occurred_at,
      COALESCE(al.ip_address::text, '0.0.0.0') AS ip_address,
      CASE
        WHEN UPPER(al.operation) LIKE '%EXPORT%' THEN 'DATA_EXPORTED'
        WHEN UPPER(al.operation) LIKE '%ROLE%' OR UPPER(al.operation) LIKE '%PERMISSION%' THEN 'PERMISSION_CHANGED'
        WHEN UPPER(al.operation) LIKE '%LOCK%' THEN 'ACCOUNT_LOCKED'
        WHEN UPPER(al.outcome) = 'DENIED' OR UPPER(al.outcome) = 'FAILED' THEN 'SUSPICIOUS_ACTIVITY'
        ELSE 'PERMISSION_CHANGED'
      END AS event_type,
      CASE
        WHEN UPPER(al.outcome) = 'DENIED' THEN 'CRITICAL'
        WHEN UPPER(al.outcome) = 'FAILED' THEN 'HIGH'
        ELSE 'MEDIUM'
      END AS severity,
      COALESCE(u2.display_name, al.actor_role, 'Superadmin') AS admin_name,
      COALESCE(u2.email, '') AS admin_email,
      al.library_id AS library_id,
      COALESCE(l.name, 'Platform Core') AS library_name,
      COALESCE(l.code, 'CORE') AS library_code,
      br_ref.id AS branch_id,
      COALESCE(br_ref.name, 'HQ') AS branch_name,
      COALESCE(plan_ref.name, 'Platform') AS plan_name,
      CASE WHEN al.library_id IS NULL THEN 'ACTIVE' ELSE COALESCE(l.status, 'UNKNOWN') END AS tenant_status,
      CASE WHEN al.library_id IS NULL THEN 'N/A' ELSE COALESCE(UPPER(inv_ref.payment_status), 'UNKNOWN') END AS payment_status,
      COALESCE(NULLIF(CONCAT_WS(', ', l.city, l.state), ''), 'Platform Network') AS location,
      COALESCE(al.reason, al.detail, al.operation) AS details
    FROM public.audit_logs al
    LEFT JOIN public.users u2 ON u2.id = al.actor_id AND u2.deleted_at IS NULL
    LEFT JOIN public.libraries l ON l.id = al.library_id AND l.deleted_at IS NULL
    LEFT JOIN LATERAL (
      SELECT b.id, b.name FROM public.branches b
      WHERE b.library_id = al.library_id AND b.deleted_at IS NULL ORDER BY b.name ASC LIMIT 1
    ) br_ref ON TRUE
    LEFT JOIN LATERAL (
      SELECT sp.name FROM public.superadmin_saas_subscriptions sub
      JOIN public.superadmin_saas_plans sp ON sp.id = sub.plan_id AND sp.deleted_at IS NULL
      WHERE sub.library_id = al.library_id AND sub.deleted_at IS NULL ORDER BY sub.starts_at DESC LIMIT 1
    ) plan_ref ON TRUE
    LEFT JOIN LATERAL (
      SELECT inv.payment_status FROM public.superadmin_billing_invoices inv
      WHERE inv.library_id = al.library_id AND inv.deleted_at IS NULL
      ORDER BY inv.issued_at DESC NULLS LAST, inv.created_at DESC LIMIT 1
    ) inv_ref ON TRUE
    WHERE ($1::timestamptz IS NULL OR al.occurred_at >= $1::timestamptz)
      AND ($2::timestamptz IS NULL OR al.occurred_at <= $2::timestamptz)
  ),
  filtered_events AS (
    SELECT * FROM unified_events
    WHERE ($3::uuid IS NULL OR library_id = $3::uuid)
      AND ($4::text IS NULL OR UPPER(severity) = UPPER($4::text) OR UPPER(event_type) = UPPER($4::text) OR UPPER(tenant_status) = UPPER($4::text))
      AND ($5::text IS NULL OR ip_address ILIKE $5::text ESCAPE '\\' OR admin_name ILIKE $5::text ESCAPE '\\' OR admin_email ILIKE $5::text ESCAPE '\\' OR details ILIKE $5::text ESCAPE '\\' OR event_type ILIKE $5::text ESCAPE '\\' OR library_name ILIKE $5::text ESCAPE '\\' OR library_code ILIKE $5::text ESCAPE '\\')
      AND ($6::text IS NULL OR admin_name = $6::text)
      AND ($7::text IS NULL OR library_name = $7::text OR branch_name = $7::text OR branch_id::text = $7::text)
      AND ($8::text IS NULL OR UPPER(plan_name) = UPPER($8::text))
      AND ($9::text IS NULL OR UPPER(payment_status) = UPPER($9::text))
  )
`;

test('analytics-security-reports SQL executes read-only cleanly on migrated PostgreSQL', async () => {
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');
    const nullParams = [null, null, null, null, null, null, null, null, null];

    const posture = await client.query(
      `SELECT count(*)::int AS cnt FROM public.user_login_attempts
       WHERE UPPER(status) = 'FAILED'
         AND (($1::timestamptz IS NULL AND $2::timestamptz IS NULL AND occurred_at >= NOW() - INTERVAL '24 hours')
              OR (($1::timestamptz IS NULL OR occurred_at >= $1::timestamptz)
                  AND ($2::timestamptz IS NULL OR occurred_at <= $2::timestamptz)
                  AND ($1::timestamptz IS NOT NULL OR $2::timestamptz IS NOT NULL)))`,
      [null, null],
    );
    assert.ok(Number.isInteger(posture.rows[0]?.cnt));

    const mfa = await client.query(
      `SELECT
         (SELECT count(DISTINCT user_id)::int FROM public.user_mfa_enrollments WHERE status = 'ACTIVE' AND deleted_at IS NULL) AS mfa_users,
         (SELECT count(*)::int FROM public.users WHERE deleted_at IS NULL) AS total_users`,
    );
    assert.ok(Number(mfa.rows[0]?.total_users) >= 0);

    const kpi = await client.query(
      `${EVENTS_UNION_CTE}
       SELECT
         count(*) FILTER (WHERE event_type = 'LOGIN_SUCCESS')::int AS total_logins,
         count(*) FILTER (WHERE event_type = 'LOGIN_FAILED')::int AS failed_logins,
         (SELECT count(*)::int FROM public.users WHERE locked_at IS NOT NULL AND deleted_at IS NULL) AS locked_accounts,
         count(*) FILTER (WHERE event_type = 'PERMISSION_CHANGED')::int AS permission_changes,
         count(*) FILTER (WHERE event_type = 'DATA_EXPORTED')::int AS data_exports,
         count(*) FILTER (WHERE event_type = 'SUSPICIOUS_ACTIVITY')::int AS suspicious_activities
       FROM filtered_events`,
      nullParams,
    );
    assert.ok(Number(kpi.rows[0]?.total_logins) >= 0);

    const trends = await client.query(
      `${EVENTS_UNION_CTE}
       SELECT TO_CHAR(DATE_TRUNC('day', occurred_at), 'YYYY-MM-DD') AS period,
              count(*) FILTER (WHERE event_type = 'LOGIN_SUCCESS')::int AS successful_logins,
              count(*) FILTER (WHERE event_type = 'LOGIN_FAILED')::int AS failed_logins,
              count(*) FILTER (WHERE event_type IN ('SUSPICIOUS_ACTIVITY', 'ACCOUNT_LOCKED'))::int AS threat_events
       FROM filtered_events
       GROUP BY DATE_TRUNC('day', occurred_at)
       ORDER BY DATE_TRUNC('day', occurred_at) ASC
       LIMIT $10::int`,
      [...nullParams, 30],
    );
    assert.ok(Array.isArray(trends.rows));

    const countRes = await client.query(
      `${EVENTS_UNION_CTE} SELECT count(*)::int AS total_count FROM filtered_events`,
      nullParams,
    );
    const total = Number(countRes.rows[0]?.total_count ?? 0);
    assert.ok(total >= 0);

    const items = await client.query(
      `${EVENTS_UNION_CTE}
       SELECT id, occurred_at, ip_address, event_type, severity, admin_name, admin_email,
              library_name, library_code, branch_name, plan_name, tenant_status, payment_status, location, details
       FROM filtered_events
       ORDER BY occurred_at DESC, id DESC
       LIMIT $10::int OFFSET $11::int`,
      [...nullParams, 10, 0],
    );
    assert.ok(items.rows.length <= 10);

    const escapedParams = [null, null, null, null, '%\\%\\_%', null, null, null, null];
    const escapedRes = await client.query(
      `${EVENTS_UNION_CTE} SELECT count(*)::int AS total_count FROM filtered_events`,
      escapedParams,
    );
    assert.ok(Number(escapedRes.rows[0]?.total_count) >= 0);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
