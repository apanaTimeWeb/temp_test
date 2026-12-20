// RESPONSIBILITY: Unit tests for analytics-platform-reports export command, DTO format resolution, audit+outbox writes, and locale parity (Rule 11, Rule 101).
// FLOW: node --test -> superadmin-analytics-platform-reports-command-workflows.spec.ts -> Service | WriteRepo | DTO | Locales

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

import {
  buildExportSummaryMessage,
  resolveExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-domain/superadmin-analytics-platform-reports.domain.js';
import { SuperadminAnalyticsPlatformReportsPlatformReportExportRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-dto/superadmin-analytics-platform-reports-platform-report-export-request.dto.js';
import { SuperadminAnalyticsPlatformReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.js';
import { SuperadminAnalyticsPlatformReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';
import { createAnalyticsPlatformReportsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-tests/harness/analytics-platform-reports.harness.js';
import { ANALYTICS_PLATFORM_REPORTS_SEED_DATA } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-tests/harness/analytics-platform-reports.seed.js';

const ACTOR = {
  actorId: ANALYTICS_PLATFORM_REPORTS_SEED_DATA.actorId,
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
  requestId: '55555555-5555-4555-8555-555555555555',
  ipAddress: '127.0.0.1',
} as const;

test('exportReport passes filters into SQL and persists canonical audit_logs + outbox_events', async () => {
  const harness = createAnalyticsPlatformReportsHarness({ mode: 'ACTIVE' });
  const report = await harness.service.getReport(ACTOR, {
    branchId: 'Bengaluru',
    adminId: 'Owner A',
    status: 'INACTIVE',
    page: 2,
    limit: 10,
  });
  assert.equal(report.totalCount, 10);
  assert.equal(report.kpis.totalBranches, 15);

  const summaryQ = harness.executedQueries.find((q) => q.sql.includes('AS active_cnt'));
  assert.ok(summaryQ);
  assert.ok(summaryQ.sql.includes('FROM public.branches'));
  assert.equal(summaryQ.params?.[3], 'INACTIVE');
  assert.equal(summaryQ.params?.[7], 'Owner A');
  assert.equal(summaryQ.params?.[8], 'Bengaluru');

  const exported = await harness.service.exportReport(ACTOR, { format: 'json', filters: { branchId: 'Bengaluru' } });
  assert.equal(exported.format, 'JSON');

  const auditInsert = harness.txQueries.find((q) => q.sql.includes('INSERT INTO public.audit_logs'));
  assert.ok(auditInsert);
  assert.equal(auditInsert.params?.[2], 'SUPERADMIN');
  assert.equal(auditInsert.params?.[5], ACTOR.requestId);
  assert.equal(auditInsert.params?.[8], '127.0.0.1');

  const outboxInsert = harness.txQueries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
  assert.ok(outboxInsert);
  assert.equal(outboxInsert.params?.[2], 'ANALYTICS.PLATFORM_REPORT.EXPORTED');
});

test('exportReport honors format=download/json without DTO default override and reports truncation honestly', async () => {
  const dto = new SuperadminAnalyticsPlatformReportsPlatformReportExportRequestDto();
  assert.equal(dto.exportFormat, undefined);
  assert.equal(resolveExportFormat({ format: 'download' }), 'JSON');
  assert.equal(resolveExportFormat({ format: 'csv' }), 'CSV');
  assert.equal(
    buildExportSummaryMessage(100, 180, 'JSON'),
    'Exported 100 of 180 platform records as JSON (capped at 100 per request)',
  );

  const harness = createAnalyticsPlatformReportsHarness({ mode: 'ACTIVE' });
  const exported = await harness.service.exportReport(ACTOR, { format: 'download' });
  assert.equal(exported.format, 'JSON');
});

test('exportReport enforces RBAC, fails fast without writeRepository, and sanitizes audit errors', async () => {
  const harness = createAnalyticsPlatformReportsHarness({ mode: 'FAIL_AUDIT' });
  await assert.rejects(
    () => harness.service.exportReport({ actorId: 'a', roleId: 'SUPERADMIN', permissions: [] }, { format: 'csv' }),
    /FORBIDDEN/,
  );
  await assert.rejects(
    () => harness.service.exportReport(ACTOR, { format: 'csv' }),
    (err: unknown) => {
      assert.ok(err instanceof SuperadminAnalyticsPlatformReportsInternalException);
      assert.ok(!err.message.includes('RAW_PLATFORM_AUDIT_SECRET'));
      return true;
    },
  );
  const missingWrite = new SuperadminAnalyticsPlatformReportsService(harness.readRepository, harness.analyticsRepository);
  await assert.rejects(
    () => missingWrite.exportReport(ACTOR, { format: 'csv' }),
    (err: unknown) => err instanceof SuperadminAnalyticsPlatformReportsInternalException,
  );
});

test('EN and HI locale files are valid JSON with matching keys and no BOM', () => {
  const localBase = new URL('../../platform-reports-locales/', import.meta.url);
  const srcBase = new URL(
    'src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-locales/',
    `file://${process.cwd().replace(/\\/g, '/')}/`,
  );
  const base = existsSync(localBase) ? localBase : srcBase;
  for (const kind of ['errors', 'messages']) {
    const enRaw = readFileSync(new URL(`en/superadmin-analytics-platform-reports-${kind}.json`, base), 'utf8');
    const hiRaw = readFileSync(new URL(`hi/superadmin-analytics-platform-reports-${kind}.json`, base), 'utf8');
    assert.ok(!enRaw.startsWith('\uFEFF'));
    assert.ok(!hiRaw.startsWith('\uFEFF'));
    const enObj = JSON.parse(enRaw) as Record<string, Record<string, string>>;
    const hiObj = JSON.parse(hiRaw) as Record<string, Record<string, string>>;
    assert.deepEqual(
      Object.keys(hiObj[kind]?.platform_reports ?? {}).sort(),
      Object.keys(enObj[kind]?.platform_reports ?? {}).sort(),
    );
  }
});
