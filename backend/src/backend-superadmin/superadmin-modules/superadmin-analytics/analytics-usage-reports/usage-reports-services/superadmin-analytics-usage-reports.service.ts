// RESPONSIBILITY: Application service for analytics-usage-reports: enforces RBAC, validates dates, and orchestrates read/analytics/write repositories (Rule 7, Rule 38, Rule 89).
// FLOW: Query/Command Controllers -> SuperadminAnalyticsUsageReportsService -> Read/Analytics/Write Repositories

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_PERMISSIONS,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import {
  buildExportSummaryMessage,
  bytesToGigabytes,
  normalizeFilterSentinel,
  resolveDateBounds,
  resolveExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-domain/superadmin-analytics-usage-reports-calculations.domain.js';
import type { SuperadminAnalyticsUsageReportsCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-command-response.dto.js';
import type { SuperadminAnalyticsUsageReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-filter.dto.js';
import { SuperadminAnalyticsUsageReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.js';
import { SuperadminAnalyticsUsageReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-analytics.repository.js';
import { SuperadminAnalyticsUsageReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-read.repository.js';
import { SuperadminAnalyticsUsageReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-write.repository.js';

import type {
  SuperadminUsageReportsActor,
  UsageAnalyticsExportInput,
  UsageMetricsFilter,
  UsageReportOverviewResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-types/superadmin-analytics-usage-reports-types.js';

/**
 * Application service for superadmin platform usage analytics and report export.
 */
@Injectable()
export class SuperadminAnalyticsUsageReportsService {
  constructor(
    private readonly readRepository: SuperadminAnalyticsUsageReportsReadRepository,
    private readonly analyticsRepository: SuperadminAnalyticsUsageReportsAnalyticsRepository,
    private readonly writeRepository: SuperadminAnalyticsUsageReportsWriteRepository,
  ) {}

  private assertDependencies(): void {
    if (!this.readRepository || !this.analyticsRepository || !this.writeRepository) {
      throw new SuperadminAnalyticsUsageReportsInternalException(
        SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES.SERVICE_UNAVAILABLE,
      );
    }
  }

  /**
   * @description Computes usage analytics overview metrics, KPIs, trends, filter options, and paginated tenant usage rows.
   */
  async getReport(
    actor: SuperadminUsageReportsActor,
    filter?: Partial<SuperadminAnalyticsUsageReportsFilterDto>,
  ): Promise<UsageReportOverviewResult> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_ANALYTICS_USAGE_REPORTS_PERMISSIONS.VIEW,
      SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.FORBIDDEN,
    );
    this.assertDependencies();

    const { startDate, endDate } = resolveDateBounds(filter);
    const repoFilter: UsageMetricsFilter = {
      libraryId: normalizeFilterSentinel(filter?.libraryId),
      adminId: normalizeFilterSentinel(filter?.adminId),
      branchId: normalizeFilterSentinel(filter?.branchId),
      startDate,
      endDate,
      status: normalizeFilterSentinel(filter?.status),
      plan: normalizeFilterSentinel(filter?.plan),
      paymentStatus: normalizeFilterSentinel(filter?.paymentStatus),
      searchQuery: filter?.searchQuery?.trim() || undefined,
      page: filter?.page ?? SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.DEFAULT_PAGE,
      limit: filter?.limit ?? SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.DEFAULT_LIMIT,
      sortBy: filter?.sortBy ?? 'apiCalls',
      sortOrder: filter?.sortOrder ?? 'desc',
    };

    const raw = await this.readRepository.getUsageMetrics({
      libraryId: repoFilter.libraryId,
      startDate,
      endDate,
    });
    const [aggregate, filterOptions] = await Promise.all([
      this.analyticsRepository.getUsageAnalyticsAggregate(repoFilter, raw),
      this.readRepository.getFilterOptions(),
    ]);

    return {
      totalApiCalls30d: raw.totalApiCalls30d,
      totalStorageUsedGb: bytesToGigabytes(raw.databaseBytes, 3),
      generatedAt: new Date().toISOString(),
      kpis: aggregate.kpis,
      usageTrends: aggregate.usageTrends,
      items: aggregate.items,
      totalCount: aggregate.totalCount,
      page: aggregate.page,
      limit: aggregate.limit,
      filterOptions,
    };
  }

  /**
   * @description Generates a synchronous usage analytics export snapshot and records transactional audit + outbox event.
   */
  async exportReport(
    actor: SuperadminUsageReportsActor,
    request: UsageAnalyticsExportInput = {},
  ): Promise<SuperadminAnalyticsUsageReportsCommandResponseDto> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_ANALYTICS_USAGE_REPORTS_PERMISSIONS.EXPORT,
      SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.FORBIDDEN,
    );
    this.assertDependencies();

    const mergedFilter: Partial<SuperadminAnalyticsUsageReportsFilterDto> = {
      ...(request.filters ?? {}),
      libraryId: request.libraryId ?? request.filters?.libraryId,
      adminId: request.adminId ?? request.filters?.adminId,
      branchId: request.branchId ?? request.filters?.branchId,
      startDate: request.startDate ?? request.filters?.startDate,
      endDate: request.endDate ?? request.filters?.endDate,
      dateRange: request.dateRange ?? request.filters?.dateRange,
      status: request.status ?? request.filters?.status,
      plan: request.plan ?? request.filters?.plan,
      paymentStatus: request.paymentStatus ?? request.filters?.paymentStatus,
      searchQuery: request.searchQuery ?? request.filters?.searchQuery,
      sortBy: request.sortBy ?? request.filters?.sortBy,
      sortOrder: request.sortOrder ?? request.filters?.sortOrder,
      page: 1,
      limit: SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS.EXPORT_MAX_ROWS,
    };
    const report = await this.getReport(actor, mergedFilter);
    const format = resolveExportFormat(request);

    await this.writeRepository.recordExportAudit({
      actorId: actor.actorId,
      actorRole: actor.roleId,
      requestId: request.requestId,
      ipAddress: request.ipAddress,
      libraryId: normalizeFilterSentinel(mergedFilter.libraryId),
      format,
      recordCount: report.items.length,
      totalMatchedCount: report.totalCount,
    });

    return {
      exportedAt: new Date().toISOString(),
      format,
      message: buildExportSummaryMessage(report.items.length, report.totalCount, format),
      report: report as unknown as SuperadminAnalyticsUsageReportsCommandResponseDto['report'],
    };
  }
}
