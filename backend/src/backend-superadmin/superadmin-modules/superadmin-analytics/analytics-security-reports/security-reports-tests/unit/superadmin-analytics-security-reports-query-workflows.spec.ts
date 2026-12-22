// RESPONSIBILITY: Unit tests for analytics-security-reports query flows, RBAC, date validation, LIKE escaping, sort allowlist, and PII-free RAG mapper (Rule 11, Rule 101).
// FLOW: node --test -> superadmin-analytics-security-reports-query-workflows.spec.ts -> Harness | Service | Repos | Mappers

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  escapeLikePattern,
  normalizeAuditIpAddress,
  resolveDateBounds,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-domain/superadmin-analytics-security-reports-calculations.domain.js';
import { SuperadminAnalyticsSecurityReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-exceptions/superadmin-analytics-security-reports-exceptions.js';
import { resolveSecuritySortClause } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-mappers/superadmin-analytics-security-reports-filter.mapper.js';
import { SuperadminAnalyticsSecurityReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-mappers/superadmin-analytics-security-reports-rag.mapper.js';
import {
  ACTIVE_SECURITY_REPORT_FIXTURE,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MOCK_SCENARIOS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-tests/fixtures/superadmin-analytics-security-reports-mock-scenarios.js';
import { createAnalyticsSecurityReportsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-tests/harness/analytics-security-reports.harness.js';
import {
  createSeededSecurityRows,
  SECURITY_REPORTS_SEED_ACTOR,
  SECURITY_REPORTS_UNAUTHORIZED_ACTOR,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-tests/harness/analytics-security-reports.seed.js';

function createDefaultMockDs(executed: Array<{ sql: string; params?: readonly unknown[] }>) {
  const seeded = createSeededSecurityRows();
  return {
    isInitialized: true,
    async query(sql: string, params?: readonly unknown[]) {
      executed.push({ sql, params });
      if (sql.includes('AS cnt') && sql.includes('user_login_attempts')) return [seeded.posture];
      if (sql.includes('user_mfa_enrollments')) return [seeded.mfa];
      if (sql.includes('total_logins')) return [seeded.kpis];
      if (sql.includes('DATE_TRUNC')) return [{ period: '2026-06-15', successful_logins: 50, failed_logins: 20, threat_events: 1 }];
      if (sql.includes('total_count')) return [{ total_count: 1 }];
      if (sql.includes('FROM filtered_events') && sql.includes('LIMIT $10::int')) return [seeded.eventRow];
      if (sql.includes('FROM public.libraries')) return [{ id: 'lib-1', name: 'Central Library' }];
      if (sql.includes('FROM public.branches')) return [{ id: 'br-1', name: 'Main Campus' }];
      if (sql.includes('FROM public.superadmin_saas_plans')) return [{ id: 'Pro Growth', name: 'Pro Growth' }];
      if (sql.includes('FROM public.users')) return [{ id: 'Security Admin', name: 'Security Admin' }];
      return [];
    },
    async transaction() {
      return undefined;
    },
  };
}

test('read repository uses occurred_at, enforces deleted_at IS NULL, and never leaks driver error messages', async () => {
  const executed: Array<{ sql: string; params?: readonly unknown[] }> = [];
  const { readRepo } = createAnalyticsSecurityReportsHarness(createDefaultMockDs(executed));

  const metrics = await readRepo.getSecurityPostureMetrics({
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2026-12-31T23:59:59.000Z',
  });
  assert.equal(metrics.blockedAttempts24h, 12);
  assert.equal(metrics.mfaUsers, 2);
  assert.equal(metrics.totalUsers, 4);
  assert.ok(executed[0].sql.includes('occurred_at >= $1::timestamptz'));
  assert.ok(!executed[0].sql.includes('created_at >= $1'));
  assert.ok(executed[1].sql.includes('user_mfa_enrollments') && executed[1].sql.includes('deleted_at IS NULL'));

  const failing = createAnalyticsSecurityReportsHarness({
    isInitialized: true,
    async query() {
      throw new Error('SECRET_PG_DRIVER_TEXT');
    },
    async transaction() {
      return undefined;
    },
  });
  await assert.rejects(
    () => failing.readRepo.getSecurityPostureMetrics(),
    (err: unknown) =>
      err instanceof SuperadminAnalyticsSecurityReportsInternalException &&
      !err.message.includes('SECRET_PG_DRIVER_TEXT'),
  );
});

test('service computes MFA adoption, enforces RBAC, rejects NaN and inverted dates, and escapes LIKE wildcards', async () => {
  const executed: Array<{ sql: string; params?: readonly unknown[] }> = [];
  const { service } = createAnalyticsSecurityReportsHarness(createDefaultMockDs(executed));

  const report = await service.getReport(SECURITY_REPORTS_SEED_ACTOR, { searchQuery: '50%_test\\ip' });
  assert.equal(report.blockedAttempts24h, 12);
  assert.equal(report.mfaAdoptionPercent, 50);
  assert.equal(report.items[0]?.id, '11111111-1111-4111-8111-111111111111');
  const kpiCall = executed.find((q) => q.sql.includes('total_logins'));
  assert.ok(kpiCall?.sql.includes("ESCAPE '\\'"));
  assert.equal(kpiCall?.params?.[4], '%50\\%\\_test\\\\ip%');

  await assert.rejects(() => service.getReport(SECURITY_REPORTS_UNAUTHORIZED_ACTOR), /FORBIDDEN/);
  await assert.rejects(
    () => service.getReport(SECURITY_REPORTS_SEED_ACTOR, { startDate: '2026-12-31T00:00:00.000Z', endDate: '2026-01-01T00:00:00.000Z' }),
    /VALIDATION_FAILED/,
  );
  assert.throws(() => resolveDateBounds({ startDate: 'not-a-date' }), /VALIDATION_FAILED/);
  assert.throws(() => resolveDateBounds({ endDate: 'not-a-date' }), /VALIDATION_FAILED/);
});

test('domain helpers prevent prototype sort injection, sanitize IPv4/IPv6, and RAG mapper omits PII', () => {
  assert.deepEqual(resolveSecuritySortClause('__proto__', 'asc'), { column: 'occurred_at', direction: 'ASC' });
  assert.deepEqual(resolveSecuritySortClause('severity', 'desc'), { column: 'severity', direction: 'DESC' });
  assert.equal(escapeLikePattern('a%b_c\\d'), 'a\\%b\\_c\\\\d');
  assert.equal(normalizeAuditIpAddress('10.0.0.1, 192.168.1.1'), '10.0.0.1');
  assert.equal(normalizeAuditIpAddress('invalid-ip'), null);

  const rag = SuperadminAnalyticsSecurityReportsRagMapper.toRagDocument(ACTIVE_SECURITY_REPORT_FIXTURE);
  assert.equal(rag.format, 'rag');
  assert.ok(rag.document.includes('# Superadmin Security Analytics Report'));
  assert.ok(rag.document.includes('50%'));
  assert.ok(!rag.document.includes('sec@library.test'));
  assert.ok(!rag.document.includes('10.10.1.5'));
  assert.equal(Object.keys(SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MOCK_SCENARIOS).length, 8);
});

test('mapper preserves empty timestamp when occurred_at is null instead of fabricating now', async () => {
  const { analyticsRepo } = createAnalyticsSecurityReportsHarness({
    isInitialized: true,
    async query(sql: string) {
      if (sql.includes('total_count')) return [{ total_count: 1 }];
      if (sql.includes('FROM filtered_events') && sql.includes('LIMIT $10::int')) {
        return [{ id: 'evt-null', occurred_at: null, event_type: 'LOGIN_FAILED', severity: 'MEDIUM' }];
      }
      return [];
    },
    async transaction() {
      return undefined;
    },
  });

  const agg = await analyticsRepo.getSecurityAnalyticsAggregate();
  assert.equal(agg.items[0]?.timestamp, '');
  assert.equal(agg.items[0]?.status, 'UNKNOWN');
  assert.equal(agg.items[0]?.paymentStatus, 'UNKNOWN');
});
