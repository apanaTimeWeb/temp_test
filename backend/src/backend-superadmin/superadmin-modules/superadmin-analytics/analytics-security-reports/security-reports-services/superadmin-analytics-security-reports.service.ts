// RESPONSIBILITY: Application service for analytics-security-reports: orchestrates read, analytics, and write repositories with RBAC and fail-fast validation (Rule 7, Rule 38, Rule 89).
// FLOW: Query/Command Controllers -> SuperadminAnalyticsSecurityReportsService -> Read/Analytics/Write Repositories

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_PERMISSIONS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import {
  buildExportSummaryMessage,
  computeMfaAdoptionPercent,
  normalizeFilterSentinel,
  resolveDateBounds,
  resolveExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-domain/superadmin-analytics-security-reports-calculations.domain.js';
import { SuperadminAnalyticsSecurityReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-exceptions/superadmin-analytics-security-reports-exceptions.js';
import { SuperadminAnalyticsSecurityReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-analytics.repository.js';
import { SuperadminAnalyticsSecurityReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-read.repository.js';
import { SuperadminAnalyticsSecurityReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-write.repository.js';

import type {
  SecurityAnalyticsActorContext,
  SecurityAnalyticsExportInput,
  SecurityAnalyticsExportResult,
  SecurityAnalyticsFilterInput,
  SecurityAnalyticsReportOverview,
  SecurityPostureFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-types/superadmin-analytics-security-reports-types.js';

/**
 * Application service for superadmin security posture analytics and exports.
 * Intent: Enforce actor authorization, validate filter ranges, and orchestrate read/analytics/write repositories without fake fallbacks.
 * Edge Cases: Rejects invalid/inverted dates; fails fast when required repositories are missing.
 * Side Effects: Export writes append-only `audit_logs` and transactional `outbox_events`.
 * AI Notes: Never imports TypeORM entities or contains raw SQL (Rule 7, Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsService {
  constructor(
    private readonly readRepository: SuperadminAnalyticsSecurityReportsReadRepository,
    private readonly analyticsRepository: SuperadminAnalyticsSecurityReportsAnalyticsRepository,
    private readonly writeRepository: SuperadminAnalyticsSecurityReportsWriteRepository,
  ) {}

  private assertDependencies(): void {
    if (!this.readRepository || !this.analyticsRepository || !this.writeRepository) {
      throw new SuperadminAnalyticsSecurityReportsInternalException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.QUERY_FAILED,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES.SERVICE_UNAVAILABLE,
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS.QUERY_FAILED,
      );
    }
  }

  /**
   * @description Computes security posture analytics metrics, KPIs, trends, filter options, and paginated events.
   * @param actor - Verified superadmin actor context.
   * @param filter - Optional dateRange/ISO-8601 date bounds, tenant/severity filters, and pagination.
   * @returns Promise resolving to SecurityAnalyticsReportOverview.
   */
  async getReport(
    actor: SecurityAnalyticsActorContext,
    filter: SecurityAnalyticsFilterInput = {},
  ): Promise<SecurityAnalyticsReportOverview> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_ANALYTICS_SECURITY_REPORTS_PERMISSIONS.VIEW,
      SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.FORBIDDEN,
    );
    this.assertDependencies();

    const { startDate, endDate } = resolveDateBounds(filter);
    const repoFilter: SecurityPostureFilter = {
      libraryId: normalizeFilterSentinel(filter.libraryId),
      adminId: normalizeFilterSentinel(filter.adminId),
      branchId: normalizeFilterSentinel(filter.branchId),
      plan: normalizeFilterSentinel(filter.plan),
      paymentStatus: normalizeFilterSentinel(filter.paymentStatus),
      startDate,
      endDate,
      status: normalizeFilterSentinel(filter.status),
      searchQuery: filter.searchQuery?.trim() || undefined,
      page: filter.page ?? SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS.DEFAULT_PAGE,
      limit: filter.limit ?? SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS.DEFAULT_LIMIT,
      sortBy: filter.sortBy ?? 'timestamp',
      sortOrder: filter.sortOrder ?? 'desc',
    };

    const [posture, aggregate, filterOptions] = await Promise.all([
      this.readRepository.getSecurityPostureMetrics(repoFilter),
      this.analyticsRepository.getSecurityAnalyticsAggregate(repoFilter),
      this.readRepository.getFilterOptions(),
    ]);

    return {
      blockedAttempts24h: posture.blockedAttempts24h,
      mfaAdoptionPercent: computeMfaAdoptionPercent(posture.mfaUsers, posture.totalUsers),
      generatedAt: new Date().toISOString(),
      kpis: aggregate.kpis,
      auditTrends: aggregate.auditTrends,
      items: aggregate.items,
      totalCount: aggregate.totalCount,
      page: aggregate.page,
      limit: aggregate.limit,
      filterOptions,
    };
  }

  /**
   * @description Generates an awaited export snapshot and records transactional audit + outbox event.
   * @param actor - Verified superadmin actor context.
   * @param input - Export format, optional report filters, and request metadata.
   * @returns Promise resolving to SecurityAnalyticsExportResult.
   */
  async exportReport(
    actor: SecurityAnalyticsActorContext,
    input: SecurityAnalyticsExportInput = {},
  ): Promise<SecurityAnalyticsExportResult> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_ANALYTICS_SECURITY_REPORTS_PERMISSIONS.EXPORT,
      SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.FORBIDDEN,
    );
    this.assertDependencies();

    const mergedFilter: SecurityAnalyticsFilterInput = {
      ...(input.filters ?? {}),
      libraryId: input.libraryId ?? input.filters?.libraryId,
      adminId: input.adminId ?? input.filters?.adminId,
      branchId: input.branchId ?? input.filters?.branchId,
      plan: input.plan ?? input.filters?.plan,
      paymentStatus: input.paymentStatus ?? input.filters?.paymentStatus,
      startDate: input.startDate ?? input.filters?.startDate,
      endDate: input.endDate ?? input.filters?.endDate,
      dateRange: input.dateRange ?? input.filters?.dateRange,
      status: input.status ?? input.filters?.status,
      searchQuery: input.searchQuery ?? input.filters?.searchQuery,
      sortBy: input.sortBy ?? input.filters?.sortBy,
      sortOrder: input.sortOrder ?? input.filters?.sortOrder,
      page: 1,
      limit: SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS.EXPORT_MAX_ROWS,
    };

    const report = await this.getReport(actor, mergedFilter);
    const resolvedFormat = resolveExportFormat(input);

    await this.writeRepository.recordExportAudit({
      actorId: actor.actorId,
      actorRole: actor.roleId,
      requestId: input.requestId,
      ipAddress: input.ipAddress,
      libraryId: normalizeFilterSentinel(mergedFilter.libraryId),
      format: resolvedFormat,
      recordCount: report.items.length,
      totalMatchedCount: report.totalCount,
    });

    return {
      exportedAt: new Date().toISOString(),
      format: resolvedFormat,
      message: buildExportSummaryMessage(report.items.length, report.totalCount, resolvedFormat),
      report,
    };
  }
}
