// RESPONSIBILITY: Application service for analytics-platform-reports: enforces RBAC, validates filters, orchestrates Read/Analytics/Write repositories (Rule 7, Rule 89).
// FLOW: QueryController | CommandController -> SuperadminAnalyticsPlatformReportsService -> ReadRepository | AnalyticsRepository | WriteRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PERMISSIONS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import {
  buildExportSummaryMessage,
  computePlatformRetentionMetrics,
  normalizeFilterSentinel,
  resolveDateBounds,
  resolveExportFormat,
  resolvePaginationBounds,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-domain/superadmin-analytics-platform-reports.domain.js';
import {
  SuperadminAnalyticsPlatformReportsInternalException,
  SuperadminAnalyticsPlatformReportsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.js';
import { SuperadminAnalyticsPlatformReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-analytics.repository.js';
import { SuperadminAnalyticsPlatformReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.js';
import { SuperadminAnalyticsPlatformReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-write.repository.js';

import type {
  PlatformAnalyticsActorContext,
  PlatformAnalyticsExportInput,
  PlatformAnalyticsExportResult,
  PlatformAnalyticsFilterInput,
  PlatformAnalyticsReportOverview,
  PlatformLibraryLifecycleFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-types/superadmin-analytics-platform-reports.types.js';

/**
 * Application service for superadmin platform lifecycle analytics and exports.
 * Edge Cases: Fails fast on missing repositories, invalid/inverted dates, or DB errors; never returns fake defaults.
 * Side Effects: exportReport persists transactional audit_logs + outbox_events via WriteRepository.
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsService {
  constructor(
    @Optional() private readonly readRepository?: SuperadminAnalyticsPlatformReportsReadRepository,
    @Optional() private readonly analyticsRepository?: SuperadminAnalyticsPlatformReportsAnalyticsRepository,
    @Optional() private readonly writeRepository?: SuperadminAnalyticsPlatformReportsWriteRepository,
  ) {}

  private validateDateBounds(filter: PlatformAnalyticsFilterInput): void {
    const startMs = filter.startDate !== undefined ? Date.parse(filter.startDate) : undefined;
    const endMs = filter.endDate !== undefined ? Date.parse(filter.endDate) : undefined;
    if (startMs !== undefined && Number.isNaN(startMs)) {
      throw new SuperadminAnalyticsPlatformReportsValidationException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.VALIDATION_FAILED,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.INVALID_START_DATE,
        'errors.platform_reports.invalidStartDate',
      );
    }
    if (endMs !== undefined && Number.isNaN(endMs)) {
      throw new SuperadminAnalyticsPlatformReportsValidationException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.VALIDATION_FAILED,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.INVALID_END_DATE,
        'errors.platform_reports.invalidEndDate',
      );
    }
    if (startMs !== undefined && endMs !== undefined && startMs > endMs) {
      throw new SuperadminAnalyticsPlatformReportsValidationException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.VALIDATION_FAILED,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.INVALID_DATE_RANGE,
        'errors.platform_reports.invalidDateRange',
      );
    }
  }

  private toRepoFilter(filter: PlatformAnalyticsFilterInput): PlatformLibraryLifecycleFilter {
    const { startDate, endDate } = resolveDateBounds(filter);
    return {
      libraryId: normalizeFilterSentinel(filter.libraryId),
      branchId: normalizeFilterSentinel(filter.branchId),
      adminId: normalizeFilterSentinel(filter.adminId),
      startDate,
      endDate,
      status: normalizeFilterSentinel(filter.status),
      plan: normalizeFilterSentinel(filter.plan),
      paymentStatus: normalizeFilterSentinel(filter.paymentStatus),
      searchQuery: filter.searchQuery?.trim() || undefined,
      page: filter.page ?? SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.DEFAULT_PAGE,
      limit: filter.limit ?? SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.DEFAULT_LIMIT,
      sortBy: filter.sortBy ?? 'createdDate',
      sortOrder: filter.sortOrder ?? 'desc',
    };
  }

  private assertReadDependencies(): {
    readonly readRepo: SuperadminAnalyticsPlatformReportsReadRepository;
    readonly analyticsRepo: SuperadminAnalyticsPlatformReportsAnalyticsRepository;
  } {
    if (!this.readRepository || !this.analyticsRepository) {
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.SERVICE_UNAVAILABLE,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.REPO_NOT_INITIALIZED,
        'errors.platform_reports.serviceUnavailable',
      );
    }
    return { readRepo: this.readRepository, analyticsRepo: this.analyticsRepository };
  }

  /**
   * @description Computes platform library lifecycle KPIs and paginated directory overview from PostgreSQL.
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
    this.validateDateBounds(filter);
    const { readRepo, analyticsRepo } = this.assertReadDependencies();
    const repoFilter = this.toRepoFilter(filter);

    const [breakdown, ledger, filterOptions] = await Promise.all([
      analyticsRepo.getKpiAndBreakdown(repoFilter),
      readRepo.getLibraryItemsAndCount(repoFilter),
      analyticsRepo.getFilterOptions(),
    ]);
    const metrics = computePlatformRetentionMetrics(
      breakdown.counts.activeCount,
      breakdown.counts.churnedCount,
      breakdown.counts.totalCount,
    );

    const { page, limit } = resolvePaginationBounds(repoFilter.page, repoFilter.limit);
    const totalPages = Math.max(1, Math.ceil(ledger.totalCount / limit));

    return {
      activeLibraries: breakdown.counts.activeCount,
      netRetentionPercent: metrics.netRetentionPercent,
      churnRatePercent: metrics.churnRatePercent,
      generatedAt: new Date().toISOString(),
      kpis: breakdown.kpis,
      growthTimeline: breakdown.growthTimeline,
      statusDistribution: breakdown.statusDistribution,
      items: ledger.items,
      totalCount: ledger.totalCount,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
      filterOptions,
    };
  }

  /**
   * @description Generates an audited platform analytics export snapshot.
   */
  async exportReport(
    actor: PlatformAnalyticsActorContext,
    input: PlatformAnalyticsExportInput = {},
  ): Promise<PlatformAnalyticsExportResult> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PERMISSIONS.EXPORT,
      SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.FORBIDDEN,
    );
    if (!this.writeRepository) {
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.SERVICE_UNAVAILABLE,
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES.REPO_NOT_INITIALIZED,
        'errors.platform_reports.serviceUnavailable',
      );
    }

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
      sortBy: input.sortBy ?? input.filters?.sortBy,
      sortOrder: input.sortOrder ?? input.filters?.sortOrder,
      page: 1,
      limit: SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS.MAX_LIMIT,
    };
    const report = await this.getReport(actor, mergedFilter);
    const resolvedFormat = resolveExportFormat(input);
    const message = buildExportSummaryMessage(report.items.length, report.totalCount, resolvedFormat);

    await this.writeRepository.recordExportAudit({
      actorId: actor.actorId,
      actorRole: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
      libraryId: normalizeFilterSentinel(mergedFilter.libraryId),
      format: resolvedFormat,
      recordCount: report.items.length,
      totalCount: report.totalCount,
      reason: message,
    });

    return { exportedAt: new Date().toISOString(), format: resolvedFormat, message, report };
  }
}
