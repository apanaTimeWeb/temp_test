// RESPONSIBILITY: Application service for analytics-billing-reports: enforces RBAC, validates filters, orchestrates Read/Analytics/Write repositories (Rule 7, Rule 89).
// FLOW: QueryController | CommandController -> SuperadminAnalyticsBillingReportsService -> ReadRepository | AnalyticsRepository | WriteRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_PERMISSIONS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import {
  buildExportSummaryMessage,
  computeBillingSummaryMetrics,
  normalizeFilterSentinel,
  resolveDateBounds,
  resolveExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-domain/superadmin-analytics-billing-reports.domain.js';
import {
  SuperadminAnalyticsBillingReportsInternalException,
  SuperadminAnalyticsBillingReportsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.js';
import { SuperadminAnalyticsBillingReportsAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-analytics.repository.js';
import { SuperadminAnalyticsBillingReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.js';
import { SuperadminAnalyticsBillingReportsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-write.repository.js';

import type {
  BillingAnalyticsActorContext,
  BillingAnalyticsExportInput,
  BillingAnalyticsExportResult,
  BillingAnalyticsFilterInput,
  BillingAnalyticsReportOverview,
  BillingInvoiceTotalsFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-types/superadmin-analytics-billing-reports.types.js';

/**
 * Application service for superadmin billing analytics reports and exports.
 * Intent: Enforce actor authorization, validate ISO date bounds, and compute BIGINT-safe billing KPIs + paginated ledger.
 * Edge Cases: Fails fast on missing repositories, invalid/inverted dates, or DB errors; never substitutes fake zero revenue.
 * Side Effects: exportReport persists transactional audit_logs + outbox_events via WriteRepository.
 * AI Notes: Zero SQL or ORM entity imports (Rule 7, Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsBillingReportsService {
  constructor(
    @Optional() private readonly readRepository?: SuperadminAnalyticsBillingReportsReadRepository,
    @Optional() private readonly analyticsRepository?: SuperadminAnalyticsBillingReportsAnalyticsRepository,
    @Optional() private readonly writeRepository?: SuperadminAnalyticsBillingReportsWriteRepository,
  ) {}

  private validateDateBounds(filter: BillingAnalyticsFilterInput): void {
    const startMs = filter.startDate !== undefined ? Date.parse(filter.startDate) : undefined;
    const endMs = filter.endDate !== undefined ? Date.parse(filter.endDate) : undefined;
    if (startMs !== undefined && Number.isNaN(startMs)) {
      throw new SuperadminAnalyticsBillingReportsValidationException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.VALIDATION_FAILED,
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.INVALID_START_DATE,
        'errors.billing_reports.invalidStartDate',
      );
    }
    if (endMs !== undefined && Number.isNaN(endMs)) {
      throw new SuperadminAnalyticsBillingReportsValidationException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.VALIDATION_FAILED,
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.INVALID_END_DATE,
        'errors.billing_reports.invalidEndDate',
      );
    }
    if (startMs !== undefined && endMs !== undefined && startMs > endMs) {
      throw new SuperadminAnalyticsBillingReportsValidationException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.VALIDATION_FAILED,
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.INVALID_DATE_RANGE,
        'errors.billing_reports.invalidDateRange',
      );
    }
  }

  private toRepoFilter(filter: BillingAnalyticsFilterInput): BillingInvoiceTotalsFilter {
    const { startDate, endDate } = resolveDateBounds(filter);
    return {
      libraryId: normalizeFilterSentinel(filter.libraryId),
      branchId: normalizeFilterSentinel(filter.branchId),
      status: normalizeFilterSentinel(filter.status),
      adminId: normalizeFilterSentinel(filter.adminId),
      startDate,
      endDate,
      paymentStatus: normalizeFilterSentinel(filter.paymentStatus),
      plan: normalizeFilterSentinel(filter.plan),
      searchQuery: filter.searchQuery?.trim() || undefined,
      page: filter.page ?? SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_PAGE,
      limit: filter.limit ?? SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_LIMIT,
      sortBy: filter.sortBy ?? 'invoiceDate',
      sortOrder: filter.sortOrder ?? 'desc',
    };
  }

  private assertReadDependencies(): {
    readonly readRepo: SuperadminAnalyticsBillingReportsReadRepository;
    readonly analyticsRepo: SuperadminAnalyticsBillingReportsAnalyticsRepository;
  } {
    if (!this.readRepository || !this.analyticsRepository) {
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.SERVICE_UNAVAILABLE,
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.REPO_NOT_INITIALIZED,
        'errors.billing_reports.serviceUnavailable',
      );
    }
    return { readRepo: this.readRepository, analyticsRepo: this.analyticsRepository };
  }

  /**
   * @description Computes billing analytics overview metrics and paginated invoice ledger from PostgreSQL.
   * @param actor - Verified superadmin actor context.
   * @param filter - Optional libraryId, dateRange/ISO-8601 bounds, status/plan/search filters, and pagination.
   * @returns Promise resolving to BillingAnalyticsReportOverview.
   * @throws ForbiddenException if actor lacks `superadmin.analytics.view`.
   * @throws SuperadminAnalyticsBillingReportsValidationException if dates are invalid or inverted.
   * @throws SuperadminAnalyticsBillingReportsInternalException if repositories/DB are unavailable or query fails.
   */
  async getReport(
    actor: BillingAnalyticsActorContext,
    filter: BillingAnalyticsFilterInput = {},
  ): Promise<BillingAnalyticsReportOverview> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_ANALYTICS_BILLING_REPORTS_PERMISSIONS.VIEW,
      SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.FORBIDDEN,
    );
    this.validateDateBounds(filter);
    const { readRepo, analyticsRepo } = this.assertReadDependencies();
    const repoFilter = this.toRepoFilter(filter);

    const [breakdown, ledger, filterOptions] = await Promise.all([
      analyticsRepo.getKpiAndBreakdown(repoFilter),
      readRepo.getInvoiceItemsAndCount(repoFilter),
      analyticsRepo.getFilterOptions(),
    ]);
    const summary = computeBillingSummaryMetrics(
      breakdown.totals.paidMinor,
      breakdown.totals.totalMinor,
      String(breakdown.kpis.mrrMinor),
    );

    const page = repoFilter.page ?? SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_PAGE;
    const limit = repoFilter.limit ?? SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.DEFAULT_LIMIT;
    const totalPages = Math.max(1, Math.ceil(ledger.totalCount / limit));

    return {
      mrrInr: summary.mrrInr,
      arrInr: summary.arrInr,
      paidMinor: summary.paidMinorBig.toString(),
      totalMinor: summary.totalMinorBig.toString(),
      currency: breakdown.currency || 'INR',
      collectionEfficiencyPercent: summary.collectionEfficiencyPercent,
      generatedAt: new Date().toISOString(),
      kpis: breakdown.kpis,
      revenueTrend: breakdown.revenueTrend,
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
   * @description Generates a structured export payload and records an atomic audit log + outbox event.
   * @param actor - Verified superadmin actor context.
   * @param input - Export format aliases and optional direct or nested filters.
   * @returns Promise resolving to BillingAnalyticsExportResult with honest truncation reporting.
   * @throws ForbiddenException if actor lacks export permission.
   * @throws SuperadminAnalyticsBillingReportsInternalException if audit write fails or dependencies are missing.
   */
  async exportReport(
    actor: BillingAnalyticsActorContext,
    input: BillingAnalyticsExportInput = {},
  ): Promise<BillingAnalyticsExportResult> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_ANALYTICS_BILLING_REPORTS_PERMISSIONS.EXPORT,
      SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.FORBIDDEN,
    );
    if (!this.writeRepository) {
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.SERVICE_UNAVAILABLE,
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES.REPO_NOT_INITIALIZED,
        'errors.billing_reports.serviceUnavailable',
      );
    }

    const mergedFilter: BillingAnalyticsFilterInput = {
      ...(input.filters ?? {}),
      libraryId: input.libraryId ?? input.filters?.libraryId,
      branchId: input.branchId ?? input.filters?.branchId,
      status: input.status ?? input.filters?.status,
      adminId: input.adminId ?? input.filters?.adminId,
      startDate: input.startDate ?? input.filters?.startDate,
      endDate: input.endDate ?? input.filters?.endDate,
      dateRange: input.dateRange ?? input.filters?.dateRange,
      paymentStatus: input.paymentStatus ?? input.filters?.paymentStatus,
      plan: input.plan ?? input.filters?.plan,
      searchQuery: input.searchQuery ?? input.filters?.searchQuery,
      sortBy: input.sortBy ?? input.filters?.sortBy,
      sortOrder: input.sortOrder ?? input.filters?.sortOrder,
      page: 1,
      limit: SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS.MAX_LIMIT,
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
