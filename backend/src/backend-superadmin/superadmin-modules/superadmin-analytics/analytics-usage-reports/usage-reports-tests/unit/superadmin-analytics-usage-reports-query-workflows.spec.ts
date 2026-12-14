// RESPONSIBILITY: Behavioral unit tests for analytics-usage-reports repository, service, and RAG mapper.
// FLOW: node --test -> ReadRepository / Service / RagMapper assertions

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import { SuperadminAnalyticsUsageReportsInternalException, SuperadminAnalyticsUsageReportsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.js';
import { SuperadminAnalyticsUsageReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-mappers/superadmin-analytics-usage-reports-rag.mapper.js';
import { SuperadminAnalyticsUsageReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-read.repository.js';
import { SuperadminAnalyticsUsageReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-services/superadmin-analytics-usage-reports.service.js';

test('analytics-usage-reports read repository queries parameterized audit_logs and never swallows DB errors', async () => {
  const captured: Array<{ sql: string; params?: unknown[] }> = [];
  const mockDataSource = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      captured.push({ sql, params });
      if (sql.includes('audit_logs')) return [{ cnt: 120 }];
      return [{ bytes: '2147483648' }];
    },
  } as unknown as DataSource;

  const repo = new SuperadminAnalyticsUsageReportsReadRepository(mockDataSource);
  const metrics = await repo.getUsageMetrics({
    startDate: '2026-11-01T00:00:00.000Z',
    endDate: '2026-12-01T23:59:59.999Z',
  });

  assert.equal(metrics.totalApiCalls30d, 120);
  assert.equal(metrics.databaseBytes, 2147483648);
  assert.match(captured[0].sql, /occurred_at >= \$1::timestamptz AND occurred_at <= \$2::timestamptz/);
  assert.deepEqual(captured[0].params, ['2026-11-01T00:00:00.000Z', '2026-12-01T23:59:59.999Z']);

  const uninitRepo = new SuperadminAnalyticsUsageReportsReadRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.getUsageMetrics(), SuperadminAnalyticsUsageReportsInternalException);

  const failingRepo = new SuperadminAnalyticsUsageReportsReadRepository({
    isInitialized: true,
    query: async () => {
      throw new Error('pg connection lost');
    },
  } as unknown as DataSource);
  await assert.rejects(() => failingRepo.getUsageMetrics(), SuperadminAnalyticsUsageReportsInternalException);
});

test('analytics-usage-reports service computes storage GB, validates dates, enforces RBAC, and awaits exportReport', async () => {
  const mockRepo = {
    getUsageMetrics: async () => ({
      totalApiCalls30d: 450,
      databaseBytes: 1073741824, // 1 GiB
    }),
  } as unknown as SuperadminAnalyticsUsageReportsReadRepository;

  const service = new SuperadminAnalyticsUsageReportsService(mockRepo);
  const actor = { actorId: 'sa-1', roleId: 'SUPERADMIN', permissions: ['superadmin.analytics.view'] };

  const exported = await service.exportReport(actor, { exportFormat: 'JSON' });
  assert.equal(exported.format, 'JSON');
  assert.equal(exported.report.totalApiCalls30d, 450);
  assert.equal(exported.report.totalStorageUsedGb, 1);

  await assert.rejects(
    () =>
      service.getReport(actor, {
        startDate: '2026-12-10T00:00:00.000Z',
        endDate: '2026-12-01T00:00:00.000Z',
      }),
    SuperadminAnalyticsUsageReportsValidationException,
  );

  await assert.rejects(
    () => service.getReport({ actorId: 'sa-2', roleId: 'VIEWER', permissions: [] }),
    (err: unknown) => err instanceof Error && err.message.includes('ANALYTICS.USAGE_REPORTS.FORBIDDEN'),
  );
});

test('analytics-usage-reports RAG mapper formats compact markdown', () => {
  const markdown = SuperadminAnalyticsUsageReportsRagMapper.toRagDocument({
    totalApiCalls30d: 99,
    totalStorageUsedGb: 2.5,
    generatedAt: '2026-12-13T10:00:00.000Z',
  });
  assert.match(markdown, /^# Superadmin Usage Analytics Report/);
  assert.match(markdown, /\*\*Total API \/ Audit Calls \(Window\)\*\*: 99/);
  assert.match(markdown, /\*\*Total Database Storage Used \(GB\)\*\*: 2\.5/);
});
