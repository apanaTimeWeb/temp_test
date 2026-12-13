// RESPONSIBILITY: Application service for analytics-security-reports: orchestrates SuperadminAnalyticsSecurityReportsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAnalyticsSecurityReportsCommandController | SuperadminAnalyticsSecurityReportsController -> SuperadminAnalyticsSecurityReportsService -> SuperadminAnalyticsSecurityReportsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import { SuperadminAnalyticsSecurityReportsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-exceptions/superadmin-analytics-security-reports-exceptions.js';
import { SuperadminAnalyticsSecurityReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-read.repository.js';

export interface SecurityAnalyticsActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

export interface SecurityAnalyticsFilterInput {
  readonly startDate?: string;
  readonly endDate?: string;
}

export interface SecurityAnalyticsExportInput extends SecurityAnalyticsFilterInput {
  readonly exportFormat?: 'CSV' | 'JSON';
}

export interface SecurityAnalyticsReportOverview {
  readonly blockedAttempts24h: number;
  readonly mfaAdoptionPercent: number;
  readonly generatedAt: string;
}

export interface SecurityAnalyticsExportResult {
  readonly exportedAt: string;
  readonly format: 'CSV' | 'JSON';
  readonly report: SecurityAnalyticsReportOverview;
}

/**
 * Application service for superadmin security posture analytics and exports.
 * Intent: Enforce actor authorization, validate filter ranges, and compute MFA adoption & failed attempt metrics.
 * Edge Cases: Rejects inverted date ranges; returns 0% MFA adoption when totalUsers is 0.
 * Side Effects: None (read-only analytics computation).
 * AI Notes: Never imports TypeORM entities directly (Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsSecurityReportsReadRepository) {}

  /**
   * @description Computes security posture analytics metrics from authoritative database counts.
   * @param actor - Verified superadmin actor context.
   * @param filter - Optional ISO-8601 date range filters.
   * @returns Promise resolving to SecurityAnalyticsReportOverview.
   * @throws SuperadminCoreForbiddenException if actor lacks `superadmin.analytics.view`.
   * @throws SuperadminAnalyticsSecurityReportsValidationException if startDate > endDate.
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

    if (filter.startDate && filter.endDate && Date.parse(filter.startDate) > Date.parse(filter.endDate)) {
      throw new SuperadminAnalyticsSecurityReportsValidationException(
        SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS.VALIDATION_FAILED,
        'startDate must not be later than endDate.',
      );
    }

    const { blockedAttempts24h, mfaUsers, totalUsers } =
      (await this.readRepository?.getSecurityPostureMetrics(filter)) ?? {
        blockedAttempts24h: 0,
        mfaUsers: 0,
        totalUsers: 0,
      };
    const mfaAdoptionPercent = totalUsers > 0 ? Number(((mfaUsers / totalUsers) * 100).toFixed(1)) : 0;

    return {
      blockedAttempts24h,
      mfaAdoptionPercent,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * @description Generates an awaited export snapshot for the requested security analytics report.
   * @param actor - Verified superadmin actor context.
   * @param input - Export format and optional report filters.
   * @returns Promise resolving to SecurityAnalyticsExportResult.
   */
  async exportReport(
    actor: SecurityAnalyticsActorContext,
    input: SecurityAnalyticsExportInput = {},
  ): Promise<SecurityAnalyticsExportResult> {
    const report = await this.getReport(actor, input);
    return {
      exportedAt: new Date().toISOString(),
      format: input.exportFormat ?? 'CSV',
      report,
    };
  }
}
