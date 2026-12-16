// RESPONSIBILITY: Application service for analytics-billing-reports: orchestrates SuperadminAnalyticsBillingReportsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAnalyticsBillingReportsCommandController | SuperadminAnalyticsBillingReportsController -> SuperadminAnalyticsBillingReportsService -> SuperadminAnalyticsBillingReportsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import { SuperadminAnalyticsBillingReportsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.js';
import {
  SuperadminAnalyticsBillingReportsReadRepository,
  type BillingInvoiceTotalsFilter,
  type BillingReportOverviewAggregateResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.js';

export interface BillingAnalyticsActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

export interface BillingAnalyticsFilterInput {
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

export interface BillingAnalyticsExportInput extends BillingAnalyticsFilterInput {
  readonly exportFormat?: 'CSV' | 'JSON';
  readonly format?: 'excel' | 'pdf' | 'csv' | 'print' | 'download' | 'json';
  readonly filters?: BillingAnalyticsFilterInput;
}

export interface BillingAnalyticsReportOverview {
  readonly mrrInr: number;
  readonly arrInr: number;
  readonly paidMinor: string;
  readonly totalMinor: string;
  readonly currency: 'INR';
  readonly collectionEfficiencyPercent: number;
  readonly generatedAt: string;
  readonly kpis: BillingReportOverviewAggregateResult['kpis'];
  readonly revenueTrend: BillingReportOverviewAggregateResult['revenueTrend'];
  readonly items: BillingReportOverviewAggregateResult['items'];
  readonly totalCount: number;
  readonly filterOptions: BillingReportOverviewAggregateResult['filterOptions'];
}

export interface BillingAnalyticsExportResult {
  readonly exportedAt: string;
  readonly format: 'CSV' | 'JSON';
  readonly message: string;
  readonly report: BillingAnalyticsReportOverview;
}

function normalizeSentinel(value?: string): string | undefined {
  if (!value || value === 'ALL' || value.trim() === '') return undefined;
  return value.trim();
}

function resolveDateBounds(filter: BillingAnalyticsFilterInput): { startDate?: string; endDate?: string } {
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
 * Application service for superadmin billing analytics reports and exports.
 * Intent: Enforce actor authorization, validate filter ranges, and compute BIGINT-safe billing KPIs + table overview.
 * Edge Cases: Returns 0% collection efficiency when totalMinor is 0; rejects inverted date ranges.
 * Side Effects: None (read-only analytics computation).
 * AI Notes: Never imports TypeORM entities directly (Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsBillingReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsBillingReportsReadRepository) {}

  /**
   * @description Computes billing analytics overview metrics and paginated invoice ledger from authoritative PostgreSQL aggregates.
   * @param actor - Verified superadmin actor context.
   * @param filter - Optional libraryId, dateRange/ISO-8601 date bounds, status/plan/search filters, and pagination.
   * @returns Promise resolving to BillingAnalyticsReportOverview.
   * @throws SuperadminCoreForbiddenException if actor lacks `superadmin.analytics.view`.
   * @throws SuperadminAnalyticsBillingReportsValidationException if startDate > endDate.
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

    if (filter.startDate && filter.endDate && Date.parse(filter.startDate) > Date.parse(filter.endDate)) {
      throw new SuperadminAnalyticsBillingReportsValidationException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.VALIDATION_FAILED,
        'startDate must not be later than endDate.',
      );
    }

    const { startDate, endDate } = resolveDateBounds(filter);
    const repoFilter: BillingInvoiceTotalsFilter = {
      libraryId: normalizeSentinel(filter.libraryId),
      branchId: normalizeSentinel(filter.branchId),
      status: normalizeSentinel(filter.status),
      adminId: normalizeSentinel(filter.adminId),
      startDate,
      endDate,
      paymentStatus: normalizeSentinel(filter.paymentStatus),
      plan: normalizeSentinel(filter.plan),
      searchQuery: filter.searchQuery?.trim() || undefined,
      page: filter.page ?? 1,
      limit: filter.limit ?? 10,
      sortBy: filter.sortBy ?? 'invoiceDate',
      sortOrder: filter.sortOrder ?? 'desc',
    };

    const aggregate: BillingReportOverviewAggregateResult | undefined = this.readRepository
      ? typeof this.readRepository.getBillingOverviewData === 'function'
        ? await this.readRepository.getBillingOverviewData(repoFilter)
        : undefined
      : undefined;

    const totals = aggregate?.totals ?? (await this.readRepository?.getInvoiceTotals(repoFilter)) ?? {
      paidMinor: '0',
      totalMinor: '0',
    };
    const paidMinorBig = BigInt(totals.paidMinor);
    const totalMinorBig = BigInt(totals.totalMinor);

    const mrrInr = Number((paidMinorBig + 50n) / 100n);
    const collectionEfficiencyPercent =
      totalMinorBig > 0n ? Number(((paidMinorBig * 1000n) / totalMinorBig)) / 10 : 0;

    return {
      mrrInr,
      arrInr: mrrInr * 12,
      paidMinor: paidMinorBig.toString(),
      totalMinor: totalMinorBig.toString(),
      currency: 'INR',
      collectionEfficiencyPercent,
      generatedAt: new Date().toISOString(),
      kpis: aggregate?.kpis ?? {
        totalRevenueMinor: Number(paidMinorBig),
        mrrMinor: Number(paidMinorBig),
        yrrMinor: Number(paidMinorBig * 12n),
        pendingInvoicesCount: 0,
        pendingAmountMinor: 0,
        failedPaymentsCount: 0,
        failedAmountMinor: 0,
        refundsCount: 0,
        refundAmountMinor: 0,
        planWiseIncome: [],
      },
      revenueTrend: aggregate?.revenueTrend ?? [],
      items: aggregate?.items ?? [],
      totalCount: aggregate?.totalCount ?? 0,
      filterOptions: aggregate?.filterOptions ?? {
        libraries: [],
        branches: [],
        plans: [],
        paymentStatuses: ['PAID', 'PENDING', 'FAILED', 'REFUNDED', 'OVERDUE'],
        admins: [],
      },
    };
  }

  /**
   * @description Generates a structured export payload for the requested billing analytics report.
   * @param actor - Verified superadmin actor context.
   * @param input - Export format and optional report filters.
   * @returns Promise resolving to BillingAnalyticsExportResult with awaited report snapshot.
   */
  async exportReport(
    actor: BillingAnalyticsActorContext,
    input: BillingAnalyticsExportInput = {},
  ): Promise<BillingAnalyticsExportResult> {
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
      message: `Exported ${report.items.length} billing records as ${resolvedFormat}`,
      report,
    };
  }
}
