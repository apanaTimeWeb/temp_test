// RESPONSIBILITY: Standalone test harness bootstrapping analytics-billing-reports offline without host monolith (Gate 8).
// FLOW: Unit tests -> createAnalyticsBillingReportsHarness() -> Service + Read/Analytics/Write Repositories

import { SuperadminAnalyticsBillingReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-analytics.repository.js';
import { SuperadminAnalyticsBillingReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.js';
import { SuperadminAnalyticsBillingReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-write.repository.js';
import { SuperadminAnalyticsBillingReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-services/superadmin-analytics-billing-reports.service.js';
import { ANALYTICS_BILLING_REPORTS_SEED_DATA } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-tests/harness/analytics-billing-reports.seed.js';

import type { DataSource } from 'typeorm';

export interface BillingReportsHarnessQueryRecord {
  readonly sql: string;
  readonly params: unknown[] | undefined;
}

export interface AnalyticsBillingReportsHarness {
  readonly service: SuperadminAnalyticsBillingReportsService;
  readonly readRepository: SuperadminAnalyticsBillingReportsReadRepository;
  readonly analyticsRepository: SuperadminAnalyticsBillingReportsAnalyticsRepository;
  readonly writeRepository: SuperadminAnalyticsBillingReportsWriteRepository;
  readonly executedQueries: BillingReportsHarnessQueryRecord[];
  readonly txQueries: BillingReportsHarnessQueryRecord[];
}

/**
 * Creates a self-contained offline harness for analytics-billing-reports unit verification.
 * Intent: Wire real Service + Read/Analytics/Write repositories over a deterministic mock DataSource.
 * Edge Cases: Supports simulating empty datasets or database failures via options.
 * Side Effects: None (records executed SQL statements in arrays for test assertions).
 * AI Notes: Never imported by production modules; strictly test harness code (Gate 8).
 */
export function createAnalyticsBillingReportsHarness(options: {
  readonly mode?: 'ACTIVE' | 'EMPTY' | 'FAIL_QUERY' | 'FAIL_AUDIT';
} = {}): AnalyticsBillingReportsHarness {
  const mode = options.mode ?? 'ACTIVE';
  const executedQueries: BillingReportsHarnessQueryRecord[] = [];
  const txQueries: BillingReportsHarnessQueryRecord[] = [];

  const mockDataSource = {
    isInitialized: true,
    async query(sql: string, params?: unknown[]): Promise<unknown[]> {
      executedQueries.push({ sql, params });
      if (mode === 'FAIL_QUERY') {
        throw new Error('SECRET_INTERNAL_PG_ERROR_DO_NOT_LEAK');
      }
      if (sql.includes('AS mrr_minor')) {
        return [{ mrr_minor: mode === 'EMPTY' ? '0' : '199900' }];
      }
      if (sql.includes('COUNT(*)::int AS total_count')) {
        return [{ total_count: mode === 'EMPTY' ? 0 : 1 }];
      }
      if (sql.includes('paid_minor')) {
        return [
          {
            paid_minor: mode === 'EMPTY' ? '0' : ANALYTICS_BILLING_REPORTS_SEED_DATA.paidMinor,
            total_minor: mode === 'EMPTY' ? '0' : ANALYTICS_BILLING_REPORTS_SEED_DATA.totalMinor,
            pending_count: mode === 'EMPTY' ? 0 : 1,
            pending_minor: mode === 'EMPTY' ? '0' : '590000',
            failed_count: 0,
            failed_minor: '0',
            refunds_count: 0,
            refund_minor: '0',
            primary_currency: 'INR',
          },
        ];
      }
      if (sql.includes('AS invoice_number') && mode === 'ACTIVE') {
        return [
          {
            id: ANALYTICS_BILLING_REPORTS_SEED_DATA.invoiceId,
            invoice_number: 'INV-Q-1',
            library_name: 'Central Library',
            billing_name: 'HQ',
            plan_name: 'Growth',
            billing_cycle: 'QUARTERLY',
            amount_minor: '590000',
            tax_minor: '90000',
            payment_status: 'PAID',
            payment_method: 'UPI',
            transaction_id: 'TXN-Q1',
            invoice_date: '2026-03-01T00:00:00.000Z',
            due_date: '2026-03-16',
            paid_at: '2026-03-02T00:00:00.000Z',
          },
        ];
      }
      return [];
    },
    async transaction(
      _isolation: string,
      work: (manager: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<void>,
    ): Promise<void> {
      if (mode === 'FAIL_AUDIT') {
        throw new Error('RAW_SQL_CONSTRAINT_SECRET');
      }
      await work({
        async query(sql: string, params?: unknown[]): Promise<unknown[]> {
          txQueries.push({ sql, params });
          if (sql.includes('FROM public.users')) {
            return [{ id: ANALYTICS_BILLING_REPORTS_SEED_DATA.actorId }];
          }
          return [];
        },
      });
    },
  } as unknown as DataSource;

  const readRepository = new SuperadminAnalyticsBillingReportsReadRepository(mockDataSource);
  const analyticsRepository = new SuperadminAnalyticsBillingReportsAnalyticsRepository(mockDataSource);
  const writeRepository = new SuperadminAnalyticsBillingReportsWriteRepository(mockDataSource);
  const service = new SuperadminAnalyticsBillingReportsService(readRepository, analyticsRepository, writeRepository);

  return { service, readRepository, analyticsRepository, writeRepository, executedQueries, txQueries };
}
