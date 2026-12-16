// RESPONSIBILITY: Application service for analytics-platform-reports: orchestrates SuperadminAnalyticsPlatformReportsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAnalyticsPlatformReportsCommandController | SuperadminAnalyticsPlatformReportsController -> SuperadminAnalyticsPlatformReportsService -> SuperadminAnalyticsPlatformReportsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import { SuperadminAnalyticsPlatformReportsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.js';
import {
  SuperadminAnalyticsPlatformReportsReadRepository,
  type PlatformLibraryLifecycleFilter,
  type PlatformOverviewAggregateResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.js';

export interface PlatformAnalyticsActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

export interface PlatformAnalyticsFilterInput {
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly plan?: string;
  readonly status?: string;
  readonly adminId?: string;
  readonly paymentStatus?: string;
  readonly dateRange?: 'today' | 'last_7_days' | 'last_30_days' | 'last_90_days' | 'this_year' | 'all_time';
  readonly searchQuery?: string;
  readonly page?: number;
  readonly limit?: number;
  readonly sortBy?: string;
  readonly sortOrder?: 'asc' | 'desc';
  readonly startDate?: string;
  readonly endDate?: string;
}

export interface PlatformAnalyticsExportInput extends PlatformAnalyticsFilterInput {
  readonly exportFormat?: 'CSV' | 'JSON';
  readonly format?: 'excel' | 'pdf' | 'csv' | 'print' | 'download' | 'json';
  readonly filters?: PlatformAnalyticsFilterInput;
}

export interface PlatformAnalyticsReportOverview {
  readonly activeLibraries: number;
  readonly netRetentionPercent: number;
  readonly churnRatePercent: number;
  readonly generatedAt: string;
  readonly kpis: PlatformOverviewAggregateResult['kpis'];
  readonly growthTimeline: PlatformOverviewAggregateResult['growthTimeline'];
  readonly statusDistribution: PlatformOverviewAggregateResult['statusDistribution'];
  readonly items: PlatformOverviewAggregateResult['items'];
  readonly totalCount: number;
  readonly filterOptions: PlatformOverviewAggregateResult['filterOptions'];
}

export interface PlatformAnalyticsExportResult {
  readonly exportedAt: string;
  readonly format: 'CSV' | 'JSON';
  readonly message: string;
  readonly report: PlatformAnalyticsReportOverview;
}

function normalizeSentinel(value?: string): string | undefined {
  if (!value || value === 'ALL' || value.trim() === '') return undefined;
  return value.trim();
}

function resolveDateBounds(filter: PlatformAnalyticsFilterInput): { startDate?: string; endDate?: string } {
  if (filter.startDate || filter.endDate) {
    return { startDate: filter.startDate, endDate: filter.endDate };
  }
  const now = new Date();
  switch (filter.dateRange) {
    case 'today': {
      const start = new Date(now);
      start.setUTCHours(0, 0, 0, 0);
      return { startDate: start.toISOString(), endDate: now.toISOString() };
    }
    case 'last_7_days':
      return { startDate: new Date(now.getTime() - 7 * 86_400_000).toISOString(), endDate: now.toISOString() };
    case 'last_30_days':
      return { startDate: new Date(now.getTime() - 30 * 86_400_000).toISOString(), endDate: now.toISOString() };
    case 'last_90_days':
      return { startDate: new Date(now.getTime() - 90 * 86_400_000).toISOString(), endDate: now.toISOString() };
    case 'this_year': {
      const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0));
      return { startDate: start.toISOString(), endDate: now.toISOString() };
    }
    case 'all_time':
    default:
      return {};
  }
}

/**
 * Application service for superadmin platform lifecycle analytics and exports.
 * Intent: Enforce actor authorization, validate filter ranges, and compute retention/churn metrics + directory overview.
 * Edge Cases: Rejects inverted date ranges; preserves 100% net retention when totalCount is 0.
 * Side Effects: None (read-only analytics computation).
 * AI Notes: Never imports TypeORM entities directly (Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsPlatformReportsReadRepository) {}

  /**
   * @description Computes platform library lifecycle KPIs and paginated directory overview from PostgreSQL.
   * @param actor - Verified superadmin actor context.
   * @param filter - Optional libraryId, dateRange/ISO-8601 date bounds, status/plan/search filters, and pagination.
   * @returns Promise resolving to PlatformAnalyticsReportOverview.
   * @throws SuperadminCoreForbiddenException if actor lacks `superadmin.analytics.view`.
   * @throws SuperadminAnalyticsPlatformReportsValidationException if startDate > endDate.
   */
  async getReport(
    actor: PlatformAnalyticsActorContext,
    filter: PlatformAnalyticsFilterInput = {},
  ): Promise<PlatformAnalyticsReportOverview> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PERMISSIONS.VIEW,
      SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.FORBIDDEN,
    );

    if (filter.startDate && filter.endDate && Date.parse(filter.startDate) > Date.parse(filter.endDate)) {
      throw new SuperadminAnalyticsPlatformReportsValidationException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.VALIDATION_FAILED,
        'startDate must not be later than endDate.',
      );
    }

    const { startDate, endDate } = resolveDateBounds(filter);
    const repoFilter: PlatformLibraryLifecycleFilter = {
      libraryId: normalizeSentinel(filter.libraryId),
      branchId: normalizeSentinel(filter.branchId),
      adminId: normalizeSentinel(filter.adminId),
      startDate,
      endDate,
      status: normalizeSentinel(filter.status),
      plan: normalizeSentinel(filter.plan),
      paymentStatus: normalizeSentinel(filter.paymentStatus),
      searchQuery: filter.searchQuery?.trim() || undefined,
      page: filter.page ?? 1,
      limit: filter.limit ?? 10,
      sortBy: filter.sortBy ?? 'createdDate',
      sortOrder: filter.sortOrder ?? 'desc',
    };

    const aggregate =
      this.readRepository && typeof this.readRepository.getPlatformOverviewData === 'function'
        ? await this.readRepository.getPlatformOverviewData(repoFilter)
        : undefined;

    const { activeCount, churnedCount, totalCount } =
      aggregate?.counts ??
      (await this.readRepository?.getLibraryLifecycleCounts(repoFilter)) ?? {
        activeCount: 0,
        churnedCount: 0,
        totalCount: 0,
      };
    const churnRatePercent = totalCount > 0 ? Number(((churnedCount / totalCount) * 100).toFixed(1)) : 0;
    const netRetentionPercent = totalCount > 0 ? Number((100 - churnRatePercent).toFixed(1)) : 100;

    return {
      activeLibraries: activeCount,
      netRetentionPercent,
      churnRatePercent,
      generatedAt: new Date().toISOString(),
      kpis: aggregate?.kpis ?? {
        totalLibraries: totalCount,
        totalBranches: totalCount,
        activeAccounts: activeCount,
        activeAccountsRate: totalCount > 0 ? Number(((activeCount / totalCount) * 100).toFixed(1)) : 0,
        growthRate: netRetentionPercent,
        accountCreations: totalCount,
        accountCancellations: churnedCount,
        churnRate: churnRatePercent,
      },
      growthTimeline: aggregate?.growthTimeline ?? [],
      statusDistribution: aggregate?.statusDistribution ?? [],
      items: aggregate?.items ?? [],
      totalCount: aggregate?.totalCount ?? totalCount,
      filterOptions: aggregate?.filterOptions ?? {
        libraries: [],
        branches: [],
        plans: [],
        statuses: ['ACTIVE', 'SUSPENDED', 'INACTIVE', 'CHURNED'],
        paymentStatuses: ['PAID', 'PENDING', 'FAILED', 'OVERDUE'],
        admins: [],
      },
    };
  }

  /**
   * @description Generates an awaited export snapshot for the requested platform analytics report.
   * @param actor - Verified superadmin actor context.
   * @param input - Export format and optional report filters.
   * @returns Promise resolving to PlatformAnalyticsExportResult.
   */
  async exportReport(
    actor: PlatformAnalyticsActorContext,
    input: PlatformAnalyticsExportInput = {},
  ): Promise<PlatformAnalyticsExportResult> {
    const mergedFilter: PlatformAnalyticsFilterInput = {
      ...(input.filters ?? {}),
      libraryId: input.libraryId ?? input.filters?.libraryId,
      branchId: input.branchId ?? input.filters?.branchId,
      adminId: input.adminId ?? input.filters?.adminId,
      startDate: input.startDate ?? input.filters?.startDate,
      endDate: input.endDate ?? input.filters?.endDate,
      dateRange: input.dateRange ?? input.filters?.dateRange,
      status: input.status ?? input.filters?.status,
      plan: input.plan ?? input.filters?.plan,
      paymentStatus: input.paymentStatus ?? input.filters?.paymentStatus,
      searchQuery: input.searchQuery ?? input.filters?.searchQuery,
      page: 1,
      limit: 100,
    };
    const report = await this.getReport(actor, mergedFilter);
    const resolvedFormat: 'CSV' | 'JSON' =
      input.exportFormat ?? (input.format === 'json' || input.format === 'download' ? 'JSON' : 'CSV');

    await this.readRepository?.recordExportAudit({
      actorId: actor.actorId,
      libraryId: normalizeSentinel(mergedFilter.libraryId),
      format: resolvedFormat,
      recordCount: report.items.length,
    });

    return {
      exportedAt: new Date().toISOString(),
      format: resolvedFormat,
      message: `Exported ${report.items.length} platform records as ${resolvedFormat}`,
      report,
    };
  }
}
