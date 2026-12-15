// RESPONSIBILITY: Behavioral unit tests for analytics-security-reports service, PostgreSQL read repository, export, and RAG mapper (Rule 11, Rule 101).
// FLOW: node --test -> superadmin-analytics-security-reports-query-workflows.spec.ts -> Service | ReadRepository | RagMapper

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminAnalyticsSecurityReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-exceptions/superadmin-analytics-security-reports-exceptions.js';
import { SuperadminAnalyticsSecurityReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-mappers/superadmin-analytics-security-reports-rag.mapper.js';
import { SuperadminAnalyticsSecurityReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-read.repository.js';
import { SuperadminAnalyticsSecurityReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';

const ACTOR = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
} as const;

test('analytics-security-reports read repository enforces deleted_at IS NULL on MFA enrollments and never swallows DB errors', async () => {
  const queries: Array<{ sql: string; params: unknown[] | undefined }> = [];
  const mockDs = {
    isInitialized: true,
    async query(sql: string, params?: unknown[]) {
      queries.push({ sql, params });
      if (sql.includes('user_login_attempts')) {
        return [{ cnt: 7 }];
      }
      return [{ mfa_users: 3, total_users: 4 }];
    },
  };

  const repo = new SuperadminAnalyticsSecurityReportsReadRepository(mockDs as never);
  const metrics = await repo.getSecurityPostureMetrics({
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2026-12-31T23:59:59.000Z',
  });
  assert.equal(metrics.blockedAttempts24h, 7);
  assert.equal(metrics.mfaUsers, 3);
  assert.equal(metrics.totalUsers, 4);
  assert.ok(queries[1].sql.includes('user_mfa_enrollments'));
  assert.ok(queries[1].sql.includes('deleted_at IS NULL'));

  const failingRepo = new SuperadminAnalyticsSecurityReportsReadRepository({
    isInitialized: true,
    async query() {
      throw new Error('PG_CONN_RESET');
    },
  } as never);
  await assert.rejects(
    () => failingRepo.getSecurityPostureMetrics(),
    (err: unknown) => err instanceof SuperadminAnalyticsSecurityReportsInternalException,
  );
});

test('analytics-security-reports service computes MFA adoption, rejects inverted dates, enforces RBAC, and awaits exportReport', async () => {
  const repo = new SuperadminAnalyticsSecurityReportsReadRepository({
    isInitialized: true,
    async query(sql: string) {
      if (sql.includes('user_login_attempts')) return [{ cnt: 12 }];
      return [{ mfa_users: 3, total_users: 4 }];
    },
  } as never);
  const service = new SuperadminAnalyticsSecurityReportsService(repo);

  const report = await service.getReport(ACTOR);
  assert.equal(report.blockedAttempts24h, 12);
  assert.equal(report.mfaAdoptionPercent, 75);

  const exported = await service.exportReport(ACTOR, { exportFormat: 'CSV' });
  assert.equal(exported.format, 'CSV');
  assert.equal(exported.report.mfaAdoptionPercent, 75);

  await assert.rejects(
    () =>
      service.getReport(ACTOR, {
        startDate: '2026-12-31T00:00:00.000Z',
        endDate: '2026-01-01T00:00:00.000Z',
      }),
    /VALIDATION_FAILED/,
  );

  await assert.rejects(
    () => service.getReport({ actorId: 'a', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});

test('analytics-security-reports RAG mapper formats compact markdown', () => {
  const rag = SuperadminAnalyticsSecurityReportsRagMapper.toRagDocument({
    blockedAttempts24h: 12,
    mfaAdoptionPercent: 75,
    generatedAt: '2026-06-01T00:00:00.000Z',
    kpis: {
      totalLogins: 100,
      failedLogins: 12,
      lockedAccounts: 1,
      permissionChanges: 2,
      dataExports: 0,
      suspiciousActivities: 1,
      threatDistribution: [],
    },
    auditTrends: [],
    items: [],
    totalCount: 0,
    page: 1,
    limit: 20,
    filterOptions: {
      libraries: [],
      branches: [],
      plans: [],
      statuses: [],
      paymentStatuses: [],
      admins: [],
    },
  });
  assert.equal(rag.format, 'rag');
  assert.ok(rag.document.includes('# Superadmin Security Analytics Report'));
  assert.ok(rag.document.includes('75%'));
});
