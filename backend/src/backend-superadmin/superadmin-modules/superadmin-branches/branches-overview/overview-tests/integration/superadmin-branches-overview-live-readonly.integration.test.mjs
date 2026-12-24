// RESPONSIBILITY: Read-only live PostgreSQL integration test verifying Unit 08 schema and SELECT query parity.
// FLOW: node --test -> BEGIN READ ONLY -> information_schema + listBranches + audit_logs + libraries lookup -> ROLLBACK

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '../../../../../../..');

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL.trim();
  const content = fs.readFileSync(path.join(backendRoot, '.env'), 'utf8');
  const match = content.match(/^DATABASE_URL=(.+)$/m);
  if (!match) throw new Error('DATABASE_URL missing from backend/.env');
  return match[1].trim();
}

test('branches-overview live PostgreSQL read-only schema and query parity', async () => {
  const pg = require(path.join(backendRoot, 'node_modules/pg'));
  const client = new pg.Client({ connectionString: loadDatabaseUrl() });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');

    const colRes = await client.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'branches'`,
    );
    const cols = new Set(colRes.rows.map((r) => r.column_name));
    for (const required of ['id', 'library_id', 'code', 'name', 'city', 'state', 'address', 'postal_code', 'capacity', 'shifts_count', 'email', 'phone', 'opening_date', 'working_hours', 'weekly_holidays', 'status', 'allowed_modules', 'closure_notes', 'closed_at', 'revision', 'created_at', 'updated_at', 'deleted_at']) {
      assert.ok(cols.has(required), `Missing required column: ${required}`);
    }

    const listRes = await client.query(
      `SELECT b.id::text, b.library_id::text, l.name AS library_name,
              COALESCE(NULLIF(BTRIM(l.owner_name), ''), adm.admin_name) AS admin_name,
              COALESCE(NULLIF(BTRIM(l.contact_email), ''), adm.admin_email) AS admin_email,
              b.code, b.name, b.city, b.state, b.address, b.postal_code,
              b.capacity, b.shifts_count, b.email, b.phone, b.opening_date, b.working_hours, b.weekly_holidays, b.created_at,
              b.status, b.allowed_modules, b.revision,
              (SELECT COUNT(*)::int FROM public.admin_seats st WHERE st.branch_id = b.id AND st.library_id = b.library_id AND st.deleted_at IS NULL) AS configured_seats,
              (SELECT COUNT(*)::int FROM public.admin_members m WHERE m.branch_id = b.id AND m.library_id = b.library_id AND m.deleted_at IS NULL AND UPPER(COALESCE(m.status::text, 'ACTIVE')) IN ('ACTIVE', 'TRIAL')) AS active_members,
              COALESCE((SELECT SUM(GREATEST(COALESCE(m.due_fee_minor, 0), 0))::bigint FROM public.admin_members m WHERE m.branch_id = b.id AND m.library_id = b.library_id AND m.deleted_at IS NULL), 0)::text AS member_dues_minor
       FROM public.branches b
       LEFT JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT COALESCE(NULLIF(BTRIM(u.display_name), ''), u.email) AS admin_name, u.email AS admin_email
         FROM public.role_user_assignments rua
         JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
         JOIN public.users u ON u.id = rua.user_id AND u.deleted_at IS NULL
         WHERE rua.library_id = b.library_id AND rua.deleted_at IS NULL AND LOWER(r.name) = 'admin'
           AND UPPER(COALESCE(u.status::text, 'ACTIVE')) = 'ACTIVE' AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
         ORDER BY rua.created_at ASC LIMIT 1
       ) adm ON TRUE
       WHERE b.deleted_at IS NULL
       ORDER BY b.name ASC, b.id ASC
       LIMIT 20 OFFSET 0`,
    );
    assert.ok(Array.isArray(listRes.rows));
    for (const row of listRes.rows) {
      assert.ok(Number.isInteger(row.configured_seats) && row.configured_seats >= 0);
      assert.ok(Number.isInteger(row.active_members) && row.active_members >= 0);
      assert.match(String(row.member_dues_minor), /^\d+$/);
    }

    const lookupRes = await client.query(
      `SELECT l.id::text AS id, l.name, COALESCE(p.tier_type, p.name, 'STARTER') AS plan,
              COALESCE(p.branch_limit, 10)::int AS max_branches_allowed,
              COUNT(b.id) FILTER (WHERE b.deleted_at IS NULL AND b.status != 'closed')::int AS current_branch_count
       FROM public.libraries l
       LEFT JOIN LATERAL (
         SELECT s.plan_id FROM public.superadmin_saas_subscriptions s
         WHERE s.library_id = l.id AND s.deleted_at IS NULL AND s.status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'SUSPENDED')
         ORDER BY s.updated_at DESC LIMIT 1
       ) sub ON TRUE
       LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
       LEFT JOIN public.branches b ON b.library_id = l.id
       WHERE l.deleted_at IS NULL
       GROUP BY l.id, l.name, p.tier_type, p.name, p.branch_limit
       ORDER BY l.name ASC LIMIT 200`,
    );
    assert.ok(Array.isArray(lookupRes.rows));

    const auditRes = await client.query(
      `SELECT id::text AS id, actor_role, operation AS action, resource_id AS target_id, new_value, occurred_at AS created_at
       FROM public.audit_logs
       WHERE resource_type = 'branch' AND resource_id = $1
       ORDER BY occurred_at DESC LIMIT 50`,
      ['00000000-0000-4000-8000-000000000000'],
    );
    assert.ok(Array.isArray(auditRes.rows));
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    await client.end();
  }
});
