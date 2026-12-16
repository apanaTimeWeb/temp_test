// RESPONSIBILITY: Unit tests for analytics-billing-reports command export, audit logging, and branch/status/admin filter SQL bindings.
// FLOW: node --test -> superadmin-analytics-billing-reports-command-workflows.spec.ts -> Service | ReadRepository

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminAnalyticsBillingReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.js';
import { SuperadminAnalyticsBillingReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';

const ACTOR_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ACTOR = {
  actorId: ACTOR_ID,
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.analytics.view'],
} as const;

test('analytics-billing-reports passes branchId, status, and adminId filters into parameterized SQL and records export audit_logs + outbox_events', async () => {
  const executedQueries: Array<{ sql: string; params: unknown[] | undefined }> = [];
  const txQueries: Array<{ sql: string; params: unknown[] | undefined }> = [];

  const mockDataSource = {
    isInitialized: true,
    async query(sql: string, params?: unknown[]) {
      executedQueries.push({ sql, params });
      if (sql.includes('COUNT(*)::int AS total_count')) {
        return [{ total_count: 1 }];
      }
      if (sql.includes('paid_minor')) {
        return [{ paid_minor: '150000', total_minor: '150000', pending_count: 0, pending_minor: '0', failed_count: 0, failed_minor: '0', refunds_count: 0, refund_minor: '0' }];
      }
      return [];
    },
    async transaction(_isolation: string, work: (manager: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<void>) {
      await work({
        async query(sql: string, params?: unknown[]) {
          txQueries.push({ sql, params });
          if (sql.includes('FROM public.users')) {
            return [{ id: ACTOR_ID }];
          }
          return [];
        },
      });
    },
  };

  const repo = new SuperadminAnalyticsBillingReportsReadRepository(mockDataSource as never);
  const service = new SuperadminAnalyticsBillingReportsService(repo);

  const exported = await service.exportReport(ACTOR, {
    format: 'csv',
    filters: {
      branchId: 'Main Campus',
      status: 'ACTIVE',
      adminId: 'Owner One',
    },
  });

  assert.equal(exported.format, 'CSV');
  const kpiQuery = executedQueries.find((q) => q.sql.includes('paid_minor'));
  assert.ok(kpiQuery);
  assert.equal(kpiQuery.params?.[6], 'Main Campus');
  assert.equal(kpiQuery.params?.[7], 'ACTIVE');
  assert.equal(kpiQuery.params?.[8], 'Owner One');

  assert.ok(kpiQuery.sql.includes('cn.created_at >= $2::timestamptz'));
  assert.ok(txQueries.some((q) => q.sql.includes('INSERT INTO public.audit_logs')));
  assert.ok(txQueries.some((q) => q.sql.includes('INSERT INTO public.outbox_events')));
});

test('analytics-billing-reports preserves QUARTERLY billing cycle and maps date bounds consistently', async () => {
  const repo = new SuperadminAnalyticsBillingReportsReadRepository({
    isInitialized: true,
    async query(sql: string) {
      if (sql.includes('COUNT(*)::int AS total_count')) return [{ total_count: 1 }];
      if (sql.includes('paid_minor')) return [{ paid_minor: '90000', total_minor: '90000' }];
      if (sql.includes('AS invoice_number')) {
        return [{
          id: '22222222-2222-4222-8222-222222222222',
          invoice_number: 'INV-Q-1',
          library_name: 'Central Library',
          billing_name: 'HQ',
          plan_name: 'Growth',
          billing_cycle: 'QUARTERLY',
          amount_minor: '90000',
          tax_minor: '13729',
          payment_status: 'PAID',
          payment_method: 'UPI',
          transaction_id: 'TXN-Q1',
          invoice_date: '2026-03-01T00:00:00.000Z',
          due_date: '2026-03-16',
          paid_at: '2026-03-02T00:00:00.000Z',
        }];
      }
      return [];
    },
  } as never);
  const service = new SuperadminAnalyticsBillingReportsService(repo);
  const report = await service.getReport(ACTOR);
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].billingCycle, 'QUARTERLY');
});
