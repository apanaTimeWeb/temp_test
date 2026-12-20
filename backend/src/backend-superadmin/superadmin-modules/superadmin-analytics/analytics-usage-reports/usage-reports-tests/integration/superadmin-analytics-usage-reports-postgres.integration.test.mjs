// RESPONSIBILITY: Read-only live PostgreSQL parity integration test verifying all analytics-usage-reports SQL queries execute cleanly against migrated schema.
// FLOW: node --env-file=.env --test -> superadmin-analytics-usage-reports-postgres.integration.test.mjs -> PostgreSQL (BEGIN READ ONLY + ROLLBACK)

import assert from 'node:assert/strict';
import test from 'node:test';

import pg from 'pg';

const { Client } = pg;

const FROM_JOINS = `
  FROM public.libraries l
  LEFT JOIN LATERAL (
    SELECT s.plan_id FROM public.superadmin_saas_subscriptions s
    WHERE s.library_id = l.id AND s.deleted_at IS NULL
    ORDER BY s.starts_at DESC, s.created_at DESC LIMIT 1
  ) sub ON true
  LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
  LEFT JOIN LATERAL (
    SELECT i.payment_status FROM public.superadmin_billing_invoices i
    WHERE i.library_id = l.id AND i.deleted_at IS NULL
    ORDER BY i.issued_at DESC NULLS LAST, i.created_at DESC LIMIT 1
  ) inv ON true
  LEFT JOIN LATERAL (
    SELECT count(*)::int AS branch_count, MIN(b.name) AS primary_branch_name,
           BOOL_OR(b.id::text = $9::text OR b.name = $9::text) AS matches_branch
    FROM public.branches b WHERE b.library_id = l.id AND b.deleted_at IS NULL
  ) br ON true
  LEFT JOIN LATERAL (
    SELECT count(*)::int AS api_calls, MAX(al.occurred_at) AS last_event_at
    FROM public.audit_logs al
    WHERE al.library_id = l.id
      AND ($2::timestamptz IS NULL OR al.occurred_at >= $2::timestamptz)
      AND ($3::timestamptz IS NULL OR al.occurred_at <= $3::timestamptz)
  ) act ON true
`;

const WHERE_CLAUSE = `
  l.deleted_at IS NULL
  AND ($1::uuid IS NULL OR l.id = $1::uuid)
  AND (
    $4::text IS NULL
    OR (UPPER($4::text) = 'ACTIVE' AND UPPER(l.status) IN ('ACTIVE', 'TRIAL'))
    OR (UPPER($4::text) = 'SUSPENDED' AND UPPER(l.status) = 'SUSPENDED')
    OR (UPPER($4::text) = 'PROVISIONING' AND UPPER(l.status) IN ('DRAFT', 'PROVISIONING'))
    OR (UPPER($4::text) = 'DORMANT' AND UPPER(l.status) NOT IN ('ACTIVE', 'TRIAL', 'SUSPENDED', 'DRAFT', 'PROVISIONING'))
    OR UPPER(l.status) = UPPER($4::text)
  )
  AND ($5::text IS NULL OR COALESCE(p.name, 'Standard') = $5::text)
  AND ($6::text IS NULL OR UPPER(COALESCE(inv.payment_status, 'PENDING')) = UPPER($6::text))
  AND (
    $7::text IS NULL
    OR l.name ILIKE $7::text ESCAPE '\\'
    OR l.code ILIKE $7::text ESCAPE '\\'
    OR COALESCE(l.contact_email, '') ILIKE $7::text ESCAPE '\\'
    OR COALESCE(l.owner_name, '') ILIKE $7::text ESCAPE '\\'
    OR COALESCE(br.primary_branch_name, '') ILIKE $7::text ESCAPE '\\'
  )
  AND ($8::text IS NULL OR COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) = $8::text)
  AND ($9::text IS NULL OR COALESCE(NULLIF(BTRIM(l.city), ''), 'HQ') = $9::text OR COALESCE(br.matches_branch, false) = true)
`;

test('analytics-usage-reports SQL executes read-only cleanly on migrated PostgreSQL', async () => {
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must be configured');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query('BEGIN READ ONLY');
    const nullParams = [null, null, null, null, null, null, null, null, null];

    const audit = await client.query(
      `SELECT count(*)::int AS cnt FROM public.audit_logs WHERE occurred_at >= NOW() - INTERVAL '30 days'`,
    );
    assert.ok(Number.isInteger(audit.rows[0]?.cnt));

    const dbSize = await client.query(`SELECT pg_database_size(current_database())::bigint AS bytes`);
    assert.ok(Number(dbSize.rows[0]?.bytes) > 0);

    const kpi = await client.query(
      `SELECT
         COALESCE(SUM(COALESCE(br.branch_count, 0)) FILTER (WHERE UPPER(l.status) IN ('ACTIVE', 'TRIAL')), 0)::int AS active_branches,
         COALESCE(SUM(COALESCE(p.member_limit, 0)), 0)::int AS total_members_cap,
         COALESCE(SUM(COALESCE(p.staff_limit, 0)), 0)::int AS total_staff_cap,
         COALESCE(SUM(COALESCE(p.storage_limit_bytes, 0)), 0)::bigint::text AS storage_quota_bytes,
         COALESCE(SUM(COALESCE(p.sms_credits, 0)), 0)::int AS sms_cap,
         COALESCE(SUM(COALESCE(p.whatsapp_credits, 0)), 0)::int AS whatsapp_cap
       ${FROM_JOINS} WHERE ${WHERE_CLAUSE}`,
      nullParams,
    );
    assert.ok(Number(kpi.rows[0]?.active_branches) >= 0);

    const trends = await client.query(
      `SELECT TO_CHAR(DATE_TRUNC('day', al.occurred_at), 'YYYY-MM-DD') AS period,
              count(*)::int AS api_calls,
              count(*) FILTER (
                WHERE UPPER(al.operation) LIKE '%SMS%'
                   OR UPPER(al.operation) LIKE '%WHATSAPP%'
                   OR UPPER(al.operation) LIKE '%NOTIF%'
              )::int AS messaging_count
       FROM public.audit_logs al
       WHERE ($1::uuid IS NULL OR al.library_id = $1::uuid)
         AND ($2::timestamptz IS NULL OR al.occurred_at >= $2::timestamptz)
         AND ($3::timestamptz IS NULL OR al.occurred_at <= $3::timestamptz)
       GROUP BY DATE_TRUNC('day', al.occurred_at)
       ORDER BY DATE_TRUNC('day', al.occurred_at) ASC
       LIMIT $4::int`,
      [null, null, null, 30],
    );
    assert.ok(Array.isArray(trends.rows));

    const items = await client.query(
      `SELECT l.id::text AS id, l.code, l.name,
              COALESCE(br.primary_branch_name, NULLIF(BTRIM(l.city), ''), 'HQ') AS branch_name,
              l.owner_name, l.contact_email, l.status,
              COALESCE(p.name, 'Standard') AS plan_name,
              COALESCE(p.member_limit, 0)::int AS member_limit,
              COALESCE(p.staff_limit, 0)::int AS staff_limit,
              COALESCE(p.storage_limit_bytes, 0)::bigint::text AS storage_limit_bytes,
              COALESCE(p.sms_credits, 0)::int AS sms_credits,
              COALESCE(p.whatsapp_credits, 0)::int AS whatsapp_credits,
              COALESCE(inv.payment_status, 'PENDING') AS payment_status,
              COALESCE(act.api_calls, 0)::int AS api_calls,
              COALESCE(act.last_event_at, l.updated_at) AS last_active_at
       ${FROM_JOINS} WHERE ${WHERE_CLAUSE}
       ORDER BY COALESCE(act.api_calls, 0) DESC, l.id DESC
       LIMIT $10::int OFFSET $11::int`,
      [...nullParams, 10, 0],
    );
    assert.ok(items.rows.length <= 10);

    const escaped = await client.query(
      `SELECT count(*)::int AS total_count ${FROM_JOINS} WHERE ${WHERE_CLAUSE}`,
      [null, null, null, null, null, null, '%\\%\\_%', null, null],
    );
    assert.ok(Number(escaped.rows[0]?.total_count) >= 0);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
