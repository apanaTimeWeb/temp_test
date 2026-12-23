// RESPONSIBILITY: Read-only live PostgreSQL integration test verifying all dashboard-overview SQL queries (incl. Step 2 truthful telemetry).
// FLOW: node --test -> BEGIN READ ONLY -> executes every repository SELECT -> ROLLBACK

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

test('dashboard-overview live PostgreSQL read-only query parity', async () => {
  const {
    ACTIVE_SESSION_COUNT_SQL,
    LATEST_BACKUP_SQL,
    OPEN_TICKET_STATUSES_SQL,
    PLATFORM_AUDIT_SQL,
    RECENT_BRANCHES_SQL,
    RECENT_LIBRARIES_SQL,
    RECENT_LOGINS_SQL,
    SUPERADMIN_AUDIT_SQL,
  } = await import('../../overview-repositories/superadmin-dashboard-overview-sql.helper.ts');

  const pg = require(path.join(backendRoot, 'node_modules/pg'));
  const client = new pg.Client({ connectionString: loadDatabaseUrl() });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');
    for (const sql of [
      `SELECT count(*)::int AS total, count(*) FILTER (WHERE UPPER(status) = 'ACTIVE')::int AS active, count(*) FILTER (WHERE UPPER(status) = 'SUSPENDED')::int AS suspended FROM public.libraries WHERE deleted_at IS NULL`,
      `SELECT count(*)::int AS total, count(*) FILTER (WHERE LOWER(status) = 'active')::int AS active FROM public.branches WHERE deleted_at IS NULL`,
      `SELECT count(DISTINCT rua.user_id)::int AS total FROM public.role_user_assignments rua JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL WHERE rua.deleted_at IS NULL AND LOWER(r.name) = 'admin'`,
      `SELECT count(*) FILTER (WHERE UPPER(status) IN ('ACTIVE', 'TRIAL'))::int AS active, ROUND(COALESCE(SUM(CASE WHEN UPPER(status) IN ('ACTIVE', 'TRIAL') THEN CASE billing_cycle WHEN 'YEARLY' THEN COALESCE(recurring_amount_minor, 0)::numeric / 1200 WHEN 'HALF_YEARLY' THEN COALESCE(recurring_amount_minor, 0)::numeric / 600 ELSE COALESCE(recurring_amount_minor, 0)::numeric / 100 END ELSE 0 END), 0), 0)::bigint AS mrr_inr FROM public.superadmin_saas_subscriptions WHERE deleted_at IS NULL`,
      `SELECT count(*) FILTER (WHERE LOWER(COALESCE(status, 'Open')) IN ${OPEN_TICKET_STATUSES_SQL})::int AS active FROM public.superadmin_support_tickets_records WHERE deleted_at IS NULL`,
      ACTIVE_SESSION_COUNT_SQL,
      `SELECT count(*)::int AS active FROM public.outbox_events WHERE status = 'DEAD_LETTER'`,
      `SELECT count(*)::int AS total, count(*) FILTER (WHERE state = 'active')::int AS active FROM pg_stat_activity WHERE datname = current_database()`,
      LATEST_BACKUP_SQL,
      RECENT_LIBRARIES_SQL(''),
      RECENT_BRANCHES_SQL(''),
      RECENT_LOGINS_SQL(''),
      SUPERADMIN_AUDIT_SQL(''),
      PLATFORM_AUDIT_SQL(''),
      `SELECT id, library_id, library_name, plan_name, resource_type, current_limit, requested_limit, unit, addon_fee_monthly_inr, requested_at, submitted_at, updated_at FROM public.superadmin_usage_quota_requests_records WHERE deleted_at IS NULL AND UPPER(COALESCE(status, '')) = 'PENDING' ORDER BY COALESCE(requested_at, submitted_at, updated_at) DESC, id DESC LIMIT 10`,
      `SELECT inv.id::text AS id, inv.amount_minor FROM public.superadmin_billing_invoices inv WHERE inv.deleted_at IS NULL AND UPPER(COALESCE(inv.payment_status, '')) IN ('FAILED', 'OVERDUE', 'PAST_DUE') ORDER BY inv.updated_at DESC, inv.id DESC LIMIT 5`,
      `SELECT s.id::text AS id, s.expires_at FROM public.superadmin_saas_subscriptions s WHERE s.deleted_at IS NULL AND UPPER(s.status) IN ('ACTIVE', 'TRIAL') AND s.expires_at IS NOT NULL AND s.expires_at <= NOW() + INTERVAL '7 days' ORDER BY s.expires_at ASC, s.id ASC LIMIT 5`,
    ]) {
      const res = await client.query(sql);
      assert.ok(Array.isArray(res.rows));
    }
    const {
      buildAuditClause,
      buildBranchClause,
      buildLibraryClause,
      buildLoginClause,
      buildQuotaClause,
      buildRoleAssignmentClause,
      buildSessionClause,
      buildSubscriptionClause,
      buildTicketClause,
    } = await import('../../overview-repositories/superadmin-dashboard-overview-where.helper.ts');
    const filteredCriteria = {
      timeRange: 'custom',
      sinceDate: new Date('2026-12-01T00:00:00.000Z'),
      untilDate: new Date('2026-12-31T00:00:00.000Z'),
      libraryId: '7c16444b-c5fb-4a67-bcde-52b2c6379884',
      branchId: null,
      planId: null,
      status: 'active',
    };
    const lC = buildLibraryClause(filteredCriteria);
    const bC = buildBranchClause(filteredCriteria, true);
    const rC = buildRoleAssignmentClause(filteredCriteria);
    const sC = buildSubscriptionClause(filteredCriteria);
    const seC = buildSessionClause(filteredCriteria);
    const tC = buildTicketClause(filteredCriteria);
    const lgC = buildLoginClause(filteredCriteria);
    const aC = buildAuditClause(filteredCriteria);
    const qC = buildQuotaClause(filteredCriteria);
    const fLib = await client.query(`SELECT count(*)::int AS total FROM public.libraries l WHERE l.deleted_at IS NULL ${lC.andSql}`, lC.params);
    const fBr = await client.query(`SELECT count(*)::int AS total FROM public.branches b WHERE b.deleted_at IS NULL ${bC.andSql}`, bC.params);
    await client.query(`SELECT count(DISTINCT rua.user_id)::int AS total FROM public.role_user_assignments rua JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL WHERE rua.deleted_at IS NULL AND LOWER(r.name) = 'admin' ${rC.andSql}`, rC.params);
    const fSub = await client.query(`SELECT count(*)::int AS total FROM public.superadmin_saas_subscriptions s WHERE s.deleted_at IS NULL ${sC.andSql}`, sC.params);
    const fSess = await client.query(`SELECT count(*)::int AS total FROM public.user_sessions WHERE deleted_at IS NULL AND UPPER(COALESCE(status,''))='ACTIVE' AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > NOW()) ${seC.andSql}`, seC.params);
    await client.query(`SELECT count(*)::int AS total FROM public.superadmin_support_tickets_records t WHERE t.deleted_at IS NULL ${tC.andSql}`, tC.params);
    await client.query(RECENT_LOGINS_SQL(lgC.andSql), lgC.params);
    await client.query(SUPERADMIN_AUDIT_SQL(aC.andSql), aC.params);
    await client.query(PLATFORM_AUDIT_SQL(aC.andSql), aC.params);
    await client.query(`SELECT count(*)::int AS total FROM public.superadmin_usage_quota_requests_records WHERE deleted_at IS NULL ${qC.andSql}`, qC.params);
    const optLibs = await client.query(`SELECT id::text AS value, name AS label FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC, id ASC LIMIT 500`);
    const optBranches = await client.query(`SELECT id::text AS value, name AS label, library_id::text AS library_id FROM public.branches WHERE deleted_at IS NULL ORDER BY name ASC, id ASC LIMIT 500`);
    const optPlans = await client.query(`SELECT id::text AS value, name AS label FROM public.superadmin_saas_plans WHERE deleted_at IS NULL ORDER BY name ASC, id ASC LIMIT 200`);
    const sessions = await client.query(ACTIVE_SESSION_COUNT_SQL);
    const deadJobs = await client.query(`SELECT count(*)::int AS active FROM public.outbox_events WHERE status = 'DEAD_LETTER'`);
    const branches = await client.query(RECENT_BRANCHES_SQL(''));
    const libs = await client.query(RECENT_LIBRARIES_SQL(''));
    const saAudit = await client.query(SUPERADMIN_AUDIT_SQL(''));
    const platAudit = await client.query(PLATFORM_AUDIT_SQL(''));
    console.log('LIVE PARITY:', JSON.stringify({
      activeSessions: sessions.rows[0]?.active,
      deadLetterJobs: deadJobs.rows[0]?.active,
      branchesWithManager: branches.rows.filter((b) => b.manager_name).length,
      totalBranchesSampled: branches.rows.length,
      libsSampled: libs.rows.map((l) => ({ name: l.name, students: l.student_count, seats: l.configured_seats, cap: l.total_seats })),
      filteredCentral: { libs: fLib.rows[0]?.total, branches: fBr.rows[0]?.total, subs: fSub.rows[0]?.total, sessions: fSess.rows[0]?.total },
      filterOptions: { accounts: optLibs.rows.length, branches: optBranches.rows.length, plans: optPlans.rows.length },
      saAuditTop: saAudit.rows[0]?.operation,
      platAuditTop: platAudit.rows[0]?.operation,
    }));
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    await client.end();
  }
});
