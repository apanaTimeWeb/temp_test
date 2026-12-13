// RESPONSIBILITY: Application service for analytics-platform-reports: orchestrates SuperadminAnalyticsPlatformReportsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAnalyticsPlatformReportsCommandController | SuperadminAnalyticsPlatformReportsController -> SuperadminAnalyticsPlatformReportsService -> SuperadminAnalyticsPlatformReportsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import { SuperadminAnalyticsPlatformReportsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.js';
import { SuperadminAnalyticsPlatformReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.js';

export interface PlatformAnalyticsActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

export interface PlatformAnalyticsFilterInput {
  readonly libraryId?: string;
  readonly startDate?: string;
  readonly endDate?: string;
}

export interface PlatformAnalyticsExportInput extends PlatformAnalyticsFilterInput {
  readonly exportFormat?: 'CSV' | 'JSON';
}

export interface PlatformAnalyticsReportOverview {
  readonly activeLibraries: number;
  readonly netRetentionPercent: number;
  readonly churnRatePercent: number;
  readonly generatedAt: string;
}

export interface PlatformAnalyticsExportResult {
  readonly exportedAt: string;
  readonly format: 'CSV' | 'JSON';
  readonly report: PlatformAnalyticsReportOverview;
}

/**
 * Application service for superadmin platform lifecycle analytics and exports.
 * Intent: Enforce actor authorization, validate filter ranges, and compute retention/churn metrics.
 * Edge Cases: Rejects inverted date ranges; preserves 100% net retention when totalCount is 0.
 * Side Effects: None (read-only analytics computation).
 * AI Notes: Never imports TypeORM entities directly (Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsPlatformReportsReadRepository) {}

  /**
   * @description Computes platform library lifecycle KPIs from authoritative database counts.
   * @param actor - Verified superadmin actor context.
   * @param filter - Optional libraryId and ISO-8601 date range filters.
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

    const { activeCount, churnedCount, totalCount } =
      (await this.readRepository?.getLibraryLifecycleCounts(filter)) ?? {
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
    const report = await this.getReport(actor, input);
    return {
      exportedAt: new Date().toISOString(),
      format: input.exportFormat ?? 'CSV',
      report,
    };
  }
}
