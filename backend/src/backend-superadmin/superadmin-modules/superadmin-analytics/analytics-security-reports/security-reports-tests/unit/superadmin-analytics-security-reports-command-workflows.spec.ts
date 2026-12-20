// RESPONSIBILITY: Unit tests for analytics-security-reports export workflows, canonical outbox event, DTO default safety, truncation honesty, and fail-fast audit errors (Rule 11, Rule 101).
// FLOW: node --test -> superadmin-analytics-security-reports-command-workflows.spec.ts -> Harness | Service | WriteRepository

import assert from 'node:assert/strict';
import test from 'node:test';

import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import { SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-dto/superadmin-analytics-security-reports-security-report-export-request.dto.js';
import { SuperadminAnalyticsSecurityReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-exceptions/superadmin-analytics-security-reports-exceptions.js';
import { createAnalyticsSecurityReportsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-tests/harness/analytics-security-reports.harness.js';
import {
  createSeededSecurityRows,
  SECURITY_REPORTS_SEED_ACTOR,
  SECURITY_REPORTS_SEED_ACTOR_ID,
  SECURITY_REPORTS_UNAUTHORIZED_ACTOR,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-tests/harness/analytics-security-reports.seed.js';

test('exportReport supports LAST_MONTH, binds filters, resolves UI format without premature CSV default, and writes canonical audit + outbox', async () => {
  const executedQueries: Array<{ sql: string; params?: readonly unknown[] }> = [];
  const txQueries: Array<{ sql: string; params?: readonly unknown[] }> = [];
  const seeded = createSeededSecurityRows();

  const { service } = createAnalyticsSecurityReportsHarness({
    isInitialized: true,
    async query(sql: string, params?: readonly unknown[]) {
      executedQueries.push({ sql, params });
      if (sql.includes('AS cnt') && sql.includes('user_login_attempts')) return [seeded.posture];
      if (sql.includes('user_mfa_enrollments')) return [seeded.mfa];
      if (sql.includes('total_logins')) return [seeded.kpis];
      if (sql.includes('total_count')) return [{ total_count: 145 }];
      if (sql.includes('FROM filtered_events') && sql.includes('LIMIT $10::int')) return [seeded.eventRow];
      if (sql.includes('FROM public.branches')) return [{ id: 'br-1', name: 'Main Campus' }];
      return [];
    },
    async transaction(_iso, work) {
      await work({
        async query(sql: string, params?: readonly unknown[]) {
          txQueries.push({ sql, params });
          if (sql.includes('FROM public.users')) return [{ id: SECURITY_REPORTS_SEED_ACTOR_ID }];
          return [];
        },
      });
    },
  });

  const dto = new SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto();
  assert.equal(dto.exportFormat, undefined);

  const exported = await service.exportReport(SECURITY_REPORTS_SEED_ACTOR, {
    format: 'download',
    ipAddress: '10.10.1.5, 172.16.0.1',
    filters: {
      dateRange: 'LAST_MONTH',
      adminId: 'Security Admin',
      branchId: 'Central Library',
      plan: 'Pro Growth',
      paymentStatus: 'OVERDUE',
    },
  });

  assert.equal(exported.format, 'JSON');
  assert.ok(exported.message.includes('truncated from 145'));

  const kpiQuery = executedQueries.find((q) => q.sql.includes('total_logins'));
  assert.ok(typeof kpiQuery?.params?.[0] === 'string' && kpiQuery.params[0].includes('T00:00:00.000Z'));
  assert.equal(kpiQuery?.params?.[5], 'Security Admin');
  assert.equal(kpiQuery?.params?.[6], 'Central Library');
  assert.equal(kpiQuery?.params?.[7], 'Pro Growth');
  assert.equal(kpiQuery?.params?.[8], 'OVERDUE');

  const auditInsert = txQueries.find((q) => q.sql.includes('INSERT INTO public.audit_logs'));
  assert.ok(auditInsert?.sql.includes('actor_role') && auditInsert?.sql.includes('ip_address'));
  assert.equal(auditInsert?.params?.[9], '10.10.1.5');

  const outboxInsert = txQueries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
  assert.equal(outboxInsert?.params?.[2], SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENTS.EXPORTED);
});

test('exportReport rejects unauthorized actor and fails fast when DB is unavailable or transaction fails', async () => {
  const unavailable = createAnalyticsSecurityReportsHarness({
    isInitialized: false,
    async query() {
      return [];
    },
    async transaction() {
      return undefined;
    },
  });

  await assert.rejects(
    () => unavailable.service.exportReport(SECURITY_REPORTS_UNAUTHORIZED_ACTOR, { format: 'csv' }),
    /FORBIDDEN/,
  );

  await assert.rejects(
    () =>
      unavailable.writeRepo.recordExportAudit({
        actorId: SECURITY_REPORTS_SEED_ACTOR_ID,
        format: 'CSV',
        recordCount: 1,
        totalMatchedCount: 1,
      }),
    (err: unknown) => err instanceof SuperadminAnalyticsSecurityReportsInternalException,
  );

  const txFail = createAnalyticsSecurityReportsHarness({
    isInitialized: true,
    async query() {
      return [];
    },
    async transaction() {
      throw new Error('RAW_PG_DEADLOCK_SECRET');
    },
  });

  await assert.rejects(
    () =>
      txFail.writeRepo.recordExportAudit({
        actorId: SECURITY_REPORTS_SEED_ACTOR_ID,
        format: 'JSON',
        recordCount: 1,
        totalMatchedCount: 1,
      }),
    (err: unknown) =>
      err instanceof SuperadminAnalyticsSecurityReportsInternalException &&
      !err.message.includes('RAW_PG_DEADLOCK_SECRET'),
  );
});
