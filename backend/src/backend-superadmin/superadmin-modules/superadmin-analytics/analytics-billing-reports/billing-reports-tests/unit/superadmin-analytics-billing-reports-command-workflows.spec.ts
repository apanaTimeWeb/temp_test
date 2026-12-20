// RESPONSIBILITY: Unit tests for analytics-billing-reports export command, DTO format resolution, audit+outbox writes, and locale parity (Rule 11, Rule 101).
// FLOW: node --test -> superadmin-analytics-billing-reports-command-workflows.spec.ts -> Service | WriteRepo | DTO | Locales

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

import {
  buildExportSummaryMessage,
  resolveExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-domain/superadmin-analytics-billing-reports.domain.js';
import { SuperadminAnalyticsBillingReportsBillingReportExportRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-dto/superadmin-analytics-billing-reports-billing-report-export-request.dto.js';
import { SuperadminAnalyticsBillingReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.js';
import { SuperadminAnalyticsBillingReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';
import { createAnalyticsBillingReportsHarness } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-tests/harness/analytics-billing-reports.harness.js';
import { ANALYTICS_BILLING_REPORTS_SEED_DATA } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-tests/harness/analytics-billing-reports.seed.js';

const ACTOR = {
  actorId: ANALYTICS_BILLING_REPORTS_SEED_DATA.actorId,
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
  requestId: '44444444-4444-4444-8444-444444444444',
  ipAddress: '127.0.0.1',
} as const;

test('exportReport passes filters into SQL, uses filtered credit-note CTE, and writes canonical audit+outbox event', async () => {
  const harness = createAnalyticsBillingReportsHarness({ mode: 'ACTIVE' });
  const exported = await harness.service.exportReport(ACTOR, {
    format: 'csv',
    filters: { branchId: 'Main Campus', status: 'ACTIVE', adminId: 'Owner One' },
  });

  assert.equal(exported.format, 'CSV');
  const kpiQuery = harness.executedQueries.find((q) => q.sql.includes('filtered_invoices'));
  assert.ok(kpiQuery, 'KPI query must use filtered_invoices CTE so credit-note refunds obey active filters');
  assert.equal(kpiQuery.params?.[6], 'Main Campus');
  assert.equal(kpiQuery.params?.[7], 'ACTIVE');
  assert.equal(kpiQuery.params?.[8], 'Owner One');

  const auditInsert = harness.txQueries.find((q) => q.sql.includes('INSERT INTO public.audit_logs'));
  assert.ok(auditInsert);
  assert.equal(auditInsert.params?.[2], 'SUPERADMIN');
  assert.equal(auditInsert.params?.[5], ACTOR.requestId);
  assert.equal(auditInsert.params?.[8], '127.0.0.1');

  const outboxInsert = harness.txQueries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
  assert.ok(outboxInsert);
  assert.equal(outboxInsert.params?.[2], 'ANALYTICS.BILLING_REPORT.EXPORTED');
});

test('exportReport honors format=download/json without premature DTO default override and reports truncation honestly', async () => {
  const dtoInstance = new SuperadminAnalyticsBillingReportsBillingReportExportRequestDto();
  assert.equal(dtoInstance.exportFormat, undefined);

  assert.equal(resolveExportFormat({ format: 'download' }), 'JSON');
  assert.equal(resolveExportFormat({ format: 'json' }), 'JSON');
  assert.equal(resolveExportFormat({ format: 'csv' }), 'CSV');
  assert.equal(resolveExportFormat({ exportFormat: 'CSV', format: 'json' }), 'CSV');
  assert.equal(
    buildExportSummaryMessage(100, 243, 'CSV'),
    'Exported 100 of 243 billing records as CSV (capped at 100 per request)',
  );

  const harness = createAnalyticsBillingReportsHarness({ mode: 'ACTIVE' });
  const jsonExport = await harness.service.exportReport(ACTOR, { format: 'download' });
  assert.equal(jsonExport.format, 'JSON');
});

test('exportReport enforces RBAC, fails fast without writeRepository, and sanitizes audit transaction errors', async () => {
  const harness = createAnalyticsBillingReportsHarness({ mode: 'FAIL_AUDIT' });
  await assert.rejects(
    () => harness.service.exportReport({ actorId: 'a', roleId: 'SUPERADMIN', permissions: [] }, { format: 'csv' }),
    /FORBIDDEN/,
  );

  await assert.rejects(
    () => harness.service.exportReport(ACTOR, { format: 'csv' }),
    (err: unknown) => {
      assert.ok(err instanceof SuperadminAnalyticsBillingReportsInternalException);
      assert.ok(!err.message.includes('RAW_SQL_CONSTRAINT_SECRET'));
      return true;
    },
  );

  const missingWrite = new SuperadminAnalyticsBillingReportsService(harness.readRepository, harness.analyticsRepository);
  await assert.rejects(
    () => missingWrite.exportReport(ACTOR, { format: 'csv' }),
    (err: unknown) => err instanceof SuperadminAnalyticsBillingReportsInternalException,
  );
});

test('EN and HI locale files are valid JSON with matching keys and no BOM', () => {
  const localBase = new URL('../../billing-reports-locales/', import.meta.url);
  const srcBase = new URL(
    'src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-locales/',
    `file://${process.cwd().replace(/\\/g, '/')}/`,
  );
  const base = existsSync(localBase) ? localBase : srcBase;
  for (const kind of ['errors', 'messages']) {
    const enRaw = readFileSync(new URL(`en/superadmin-analytics-billing-reports-${kind}.json`, base), 'utf8');
    const hiRaw = readFileSync(new URL(`hi/superadmin-analytics-billing-reports-${kind}.json`, base), 'utf8');
    assert.ok(!enRaw.startsWith('\uFEFF'), `EN ${kind} must not contain BOM`);
    assert.ok(!hiRaw.startsWith('\uFEFF'), `HI ${kind} must not contain BOM`);
    const enObj = JSON.parse(enRaw) as Record<string, Record<string, string>>;
    const hiObj = JSON.parse(hiRaw) as Record<string, Record<string, string>>;
    const enKeys = Object.keys(enObj[kind]?.billing_reports ?? {}).sort();
    const hiKeys = Object.keys(hiObj[kind]?.billing_reports ?? {}).sort();
    assert.deepEqual(hiKeys, enKeys);
    assert.ok(enKeys.length >= 3);
  }
});
