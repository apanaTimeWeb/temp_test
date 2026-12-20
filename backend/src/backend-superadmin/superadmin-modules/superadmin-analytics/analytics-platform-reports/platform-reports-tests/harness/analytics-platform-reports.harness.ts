// RESPONSIBILITY: Standalone test harness bootstrapping analytics-platform-reports offline without host monolith (Gate 8).
// FLOW: Unit tests -> createAnalyticsPlatformReportsHarness() -> Service + Read/Analytics/Write Repositories

import { SuperadminAnalyticsPlatformReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-analytics.repository.js';
import { SuperadminAnalyticsPlatformReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.js';
import { SuperadminAnalyticsPlatformReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-write.repository.js';
import { SuperadminAnalyticsPlatformReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-services/superadmin-analytics-platform-reports.service.js';
import { ANALYTICS_PLATFORM_REPORTS_SEED_DATA } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-tests/harness/analytics-platform-reports.seed.js';

import type { DataSource } from 'typeorm';

export interface PlatformReportsHarnessQueryRecord {
  readonly sql: string;
  readonly params: unknown[] | undefined;
}

export interface AnalyticsPlatformReportsHarness {
  readonly service: SuperadminAnalyticsPlatformReportsService;
  readonly readRepository: SuperadminAnalyticsPlatformReportsReadRepository;
  readonly analyticsRepository: SuperadminAnalyticsPlatformReportsAnalyticsRepository;
  readonly writeRepository: SuperadminAnalyticsPlatformReportsWriteRepository;
  readonly executedQueries: PlatformReportsHarnessQueryRecord[];
  readonly txQueries: PlatformReportsHarnessQueryRecord[];
}

/**
 * Creates a self-contained offline harness for analytics-platform-reports unit verification.
 */
export function createAnalyticsPlatformReportsHarness(options: {
  readonly mode?: 'ACTIVE' | 'EMPTY' | 'FAIL_QUERY' | 'FAIL_AUDIT';
} = {}): AnalyticsPlatformReportsHarness {
  const mode = options.mode ?? 'ACTIVE';
  const executedQueries: PlatformReportsHarnessQueryRecord[] = [];
  const txQueries: PlatformReportsHarnessQueryRecord[] = [];

  const mockDataSource = {
    isInitialized: true,
    async query(sql: string, params?: unknown[]): Promise<unknown[]> {
      executedQueries.push({ sql, params });
      if (mode === 'FAIL_QUERY') {
        throw new Error('SECRET_PLATFORM_PG_ERROR_DO_NOT_LEAK');
      }
      if (sql.includes('AS active_cnt')) {
        return [
          {
            active_cnt: mode === 'EMPTY' ? 0 : ANALYTICS_PLATFORM_REPORTS_SEED_DATA.activeCount,
            churned_cnt: mode === 'EMPTY' ? 0 : ANALYTICS_PLATFORM_REPORTS_SEED_DATA.churnedCount,
            total_cnt: mode === 'EMPTY' ? 0 : ANALYTICS_PLATFORM_REPORTS_SEED_DATA.totalCount,
            total_branches: mode === 'EMPTY' ? 0 : ANALYTICS_PLATFORM_REPORTS_SEED_DATA.totalBranches,
          },
        ];
      }
      if (sql.includes('AS total_count')) {
        return [{ total_count: mode === 'EMPTY' ? 0 : ANALYTICS_PLATFORM_REPORTS_SEED_DATA.totalCount }];
      }
      if (sql.includes('AS status_group')) {
        return mode === 'EMPTY'
          ? []
          : [
              { status_group: 'ACTIVE', cnt: ANALYTICS_PLATFORM_REPORTS_SEED_DATA.activeCount },
              { status_group: 'CHURNED', cnt: ANALYTICS_PLATFORM_REPORTS_SEED_DATA.churnedCount },
            ];
      }
      if (sql.includes('l.contact_email') && mode === 'ACTIVE') {
        return [
          {
            id: ANALYTICS_PLATFORM_REPORTS_SEED_DATA.libraryId,
            name: 'Central Library',
            code: 'LIB-001',
            city: 'Bengaluru',
            state: 'Karnataka',
            owner_name: 'Owner One',
            contact_email: 'owner@example.com',
            plan_name: 'Growth',
            branch_count: 2,
            branch_limit: 5,
            status: 'ACTIVE',
            payment_status: 'PAID',
            created_at: '2026-01-10T00:00:00.000Z',
            updated_at: '2026-06-01T00:00:00.000Z',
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
        throw new Error('RAW_PLATFORM_AUDIT_SECRET');
      }
      await work({
        async query(sql: string, params?: unknown[]): Promise<unknown[]> {
          txQueries.push({ sql, params });
          if (sql.includes('FROM public.users')) {
            return [{ id: ANALYTICS_PLATFORM_REPORTS_SEED_DATA.actorId }];
          }
          return [];
        },
      });
    },
  } as unknown as DataSource;

  const readRepository = new SuperadminAnalyticsPlatformReportsReadRepository(mockDataSource);
  const analyticsRepository = new SuperadminAnalyticsPlatformReportsAnalyticsRepository(mockDataSource);
  const writeRepository = new SuperadminAnalyticsPlatformReportsWriteRepository(mockDataSource);
  const service = new SuperadminAnalyticsPlatformReportsService(readRepository, analyticsRepository, writeRepository);

  return { service, readRepository, analyticsRepository, writeRepository, executedQueries, txQueries };
}
