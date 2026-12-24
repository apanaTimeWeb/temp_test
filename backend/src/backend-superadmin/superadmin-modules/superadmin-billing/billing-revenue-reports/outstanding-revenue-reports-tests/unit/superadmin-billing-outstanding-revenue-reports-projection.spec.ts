// RESPONSIBILITY: Executable unit tests verifying late-fee persistence, audit logging, outbox emission, and revenue summary SQL for billing-revenue-reports.
// FLOW: Test runner -> CommandService & WriteRepository & ReadRepository -> PostgreSQL DataSource mock

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION,
  SUPERADMIN_BILLING_OUTSTANDING_REPORTS_UPDATE_PERMISSION,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import {
  SuperadminOutstandingRevenueReportsConflictException,
  SuperadminOutstandingRevenueReportsForbiddenException,
  SuperadminOutstandingRevenueReportsNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-exceptions/superadmin-billing-outstanding-revenue-reports-exceptions.js';
import { SuperadminBillingOutstandingRevenueReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-read.repository.js';
import { SuperadminBillingOutstandingRevenueReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-write.repository.js';
import { SuperadminBillingOutstandingRevenueReportsCommandService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-services/superadmin-billing-outstanding-revenue-reports-command.service.js';

test('applyLateFee persists penalty, audit_logs, and outbox_events transactionally in PostgreSQL', async () => {
  const queries: Array<{ sql: string; params?: unknown[] }> = [];
  const manager = {
    query: async (sql: string, params?: unknown[]) => {
      queries.push({ sql, params });
      if (sql.includes('UPDATE public.superadmin_billing_invoices_records')) {
        return [
          {
            record_id: 'uuid-inv-1',
            invoice_id: 'INV-2026-0004',
            updated_amount: 3450,
            updated_balance_due: 3450,
          },
        ];
      }
      if (sql.includes('FROM public.users')) {
        return [{ id: '11111111-1111-4111-8111-111111111111' }];
      }
      return [];
    },
  };

  const ds = {
    isInitialized: true,
    transaction: async <T>(fn: (m: typeof manager) => Promise<T>) => fn(manager),
  } as unknown as DataSource;

  const writeRepo = new SuperadminBillingOutstandingRevenueReportsWriteRepository(ds);
  const service = new SuperadminBillingOutstandingRevenueReportsCommandService(writeRepo);

  const res = await service.applyLateFee(
    {
      actorId: '11111111-1111-4111-8111-111111111111',
      roleId: 'SUPERADMIN',
      permissions: [SUPERADMIN_BILLING_OUTSTANDING_REPORTS_UPDATE_PERMISSION],
    },
    { invoiceId: 'INV-2026-0004', feeAmountInr: 500 },
  );

  assert.equal(res.invoiceId, 'INV-2026-0004');
  assert.equal(res.updatedAmountInr, 3450);
  assert.ok(queries.some((q) => q.sql.includes('invoice_number = $1')));
  const auditQ = queries.find((q) => q.sql.includes('INSERT INTO public.audit_logs'));
  assert.ok(auditQ);
  assert.match(auditQ.sql, /operation,\s*occurred_at,\s*outcome,\s*resource_type,\s*resource_id,\s*request_id/);
  assert.doesNotMatch(auditQ.sql, /\baction\b|\btarget_type\b|\btarget_id\b/);

  const updateQ = queries.find((q) => q.sql.includes('UPDATE public.superadmin_billing_invoices_records'));
  assert.ok(updateQ?.sql.includes("NOT IN ('PAID', 'REFUNDED')"));
  assert.ok(updateQ?.sql.includes('revision = COALESCE(revision, 0) + 1'));

  const outboxQ = queries.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
  assert.ok(outboxQ);
  assert.match(outboxQ.sql, /event_id,\s*event_type,\s*aggregate_id,\s*payload,\s*schema_version,\s*available_at,\s*attempt_count,\s*status/);
  assert.match(String(outboxQ.params?.[0] ?? ''), /^[0-9a-f-]{36}$/i);
  assert.equal(outboxQ.params?.[1], 'BILLING.LATE_FEE.APPLIED');

  await assert.rejects(
    () =>
      service.applyLateFee(
        {
          actorId: '11111111-1111-4111-8111-111111111111',
          roleId: 'SUPERADMIN',
          permissions: [SUPERADMIN_BILLING_OUTSTANDING_REPORTS_PERMISSION],
        },
        { invoiceId: 'INV-2026-0004', feeAmountInr: 500 },
      ),
    SuperadminOutstandingRevenueReportsForbiddenException,
  );
});

test('applyLateFee throws NotFoundException when invoice does not exist', async () => {
  const ds = {
    isInitialized: true,
    transaction: async <T>(fn: (m: { query: () => Promise<unknown[]> }) => Promise<T>) =>
      fn({ query: async () => [] }),
  } as unknown as DataSource;

  const writeRepo = new SuperadminBillingOutstandingRevenueReportsWriteRepository(ds);
  await assert.rejects(
    () => writeRepo.applyLateFee('INV-MISSING', 500),
    SuperadminOutstandingRevenueReportsNotFoundException,
  );
});

test('readRepository aggregates PostgreSQL collected revenue summary', async () => {
  const ds = {
    isInitialized: true,
    query: async () => [{ monthly_collected: 12000, annual_revenue: 96000, annual_gst: 14644 }],
  } as unknown as DataSource;

  const readRepo = new SuperadminBillingOutstandingRevenueReportsReadRepository(ds);
  const summary = await readRepo.getCollectedRevenueSummary();
  assert.equal(summary.monthlyCollectionsInr, 12000);
  assert.equal(summary.annualRevenueInr, 96000);
  assert.equal(summary.annualGstInr, 14644);
});

test('applyLateFee unwraps TypeORM [rows, affectedCount] tuple and enforces expectedRevision 409', async () => {
  const tupleDs = {
    isInitialized: true,
    transaction: async <T>(fn: (m: { query: (sql: string) => Promise<unknown> }) => Promise<T>) =>
      fn({
        query: async (sql: string) => {
          if (sql.includes('UPDATE public.superadmin_billing_invoices_records')) {
            return [[{ record_id: '11111111-1111-4111-8111-111111111111', invoice_id: 'INV-2026-TUP', updated_amount: 1680.5, updated_balance_due: 1680.5 }], 1];
          }
          return [];
        },
      }),
  } as unknown as DataSource;
  const repo = new SuperadminBillingOutstandingRevenueReportsWriteRepository(tupleDs);
  const res = await repo.applyLateFee('INV-2026-TUP', 500);
  assert.equal(res.invoiceId, 'INV-2026-TUP');
  assert.equal(res.updatedAmountInr, 1680.5);

  const conflictDs = {
    isInitialized: true,
    transaction: async <T>(fn: (m: { query: (sql: string) => Promise<unknown> }) => Promise<T>) =>
      fn({
        query: async (sql: string) => {
          if (sql.includes('UPDATE public.superadmin_billing_invoices_records')) return [[], 0];
          if (sql.includes('SELECT id FROM public.superadmin_billing_invoices_records')) return [{ id: 'exists' }];
          return [];
        },
      }),
  } as unknown as DataSource;
  const conflictRepo = new SuperadminBillingOutstandingRevenueReportsWriteRepository(conflictDs);
  await assert.rejects(
    () => conflictRepo.applyLateFee('INV-2026-TUP', 500, { actorId: 'a', actorRole: 'SUPERADMIN', expectedRevision: 9 }),
    SuperadminOutstandingRevenueReportsConflictException,
  );
});

test('readRepository preserves paise precision in collected revenue summary', async () => {
  const ds = {
    isInitialized: true,
    query: async () => [{ monthly_collected: '1234.56', annual_revenue: '9876.54', annual_gst: '1506.59' }],
  } as unknown as DataSource;
  const readRepo = new SuperadminBillingOutstandingRevenueReportsReadRepository(ds);
  const summary = await readRepo.getCollectedRevenueSummary();
  assert.equal(summary.monthlyCollectionsInr, 1234.56);
  assert.equal(summary.annualRevenueInr, 9876.54);
  assert.equal(summary.annualGstInr, 1506.59);
});
