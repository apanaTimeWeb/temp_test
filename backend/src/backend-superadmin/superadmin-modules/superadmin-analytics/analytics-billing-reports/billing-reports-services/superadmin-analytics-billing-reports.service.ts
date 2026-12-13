// RESPONSIBILITY: Application service for analytics-billing-reports: orchestrates SuperadminAnalyticsBillingReportsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAnalyticsBillingReportsCommandController | SuperadminAnalyticsBillingReportsController -> SuperadminAnalyticsBillingReportsService -> SuperadminAnalyticsBillingReportsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_BILLING_REPORTS_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import { SuperadminAnalyticsBillingReportsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.js';
import { SuperadminAnalyticsBillingReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.js';

export interface BillingAnalyticsActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

export interface BillingAnalyticsFilterInput {
  readonly libraryId?: string;
  readonly startDate?: string;
  readonly endDate?: string;
}

export interface BillingAnalyticsExportInput extends BillingAnalyticsFilterInput {
  readonly exportFormat?: 'CSV' | 'JSON';
}

export interface BillingAnalyticsReportOverview {
  readonly mrrInr: number;
  readonly arrInr: number;
  readonly paidMinor: string;
  readonly totalMinor: string;
  readonly currency: 'INR';
  readonly collectionEfficiencyPercent: number;
  readonly generatedAt: string;
}

export interface BillingAnalyticsExportResult {
  readonly exportedAt: string;
  readonly format: 'CSV' | 'JSON';
  readonly report: BillingAnalyticsReportOverview;
}

/**
 * Application service for superadmin billing analytics reports and exports.
 * Intent: Enforce actor authorization, validate filter ranges, and compute BIGINT-safe billing KPIs.
 * Edge Cases: Returns 0% collection efficiency when totalMinor is 0; rejects inverted date ranges.
 * Side Effects: None (read-only analytics computation).
 * AI Notes: Never imports TypeORM entities directly (Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsBillingReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsBillingReportsReadRepository) {}

  /**
   * @description Computes billing analytics overview metrics from authoritative invoice aggregates.
   * @param actor - Verified superadmin actor context.
   * @param filter - Optional libraryId and ISO-8601 date range filters.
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

    const totals = (await this.readRepository?.getInvoiceTotals(filter)) ?? {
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
    const report = await this.getReport(actor, input);
    return {
      exportedAt: new Date().toISOString(),
      format: input.exportFormat ?? 'CSV',
      report,
    };
  }
}
