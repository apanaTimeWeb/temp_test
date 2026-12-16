// RESPONSIBILITY: Application service for analytics-security-reports: orchestrates SuperadminAnalyticsSecurityReportsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAnalyticsSecurityReportsCommandController | SuperadminAnalyticsSecurityReportsController -> SuperadminAnalyticsSecurityReportsService -> SuperadminAnalyticsSecurityReportsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_SECURITY_REPORTS_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-constants/superadmin-analytics-security-reports-constants.js';
import { SuperadminAnalyticsSecurityReportsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-exceptions/superadmin-analytics-security-reports-exceptions.js';
import {
  SuperadminAnalyticsSecurityReportsReadRepository,
  type SecurityOverviewAggregateResult,
  type SecurityPostureFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-repositories/superadmin-analytics-security-reports-read.repository.js';

export interface SecurityAnalyticsActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

export type SecurityAnalyticsDateRange =
  | 'today'
  | 'last_7_days'
  | 'last_30_days'
  | 'last_90_days'
  | 'this_year'
  | 'all_time'
  | 'TODAY'
  | 'THIS_WEEK'
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'THIS_YEAR'
  | 'LAST_30_DAYS'
  | 'LAST_90_DAYS'
  | 'ALL_TIME';

export interface SecurityAnalyticsFilterInput {
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly plan?: string;
  readonly status?: string;
  readonly adminId?: string;
  readonly paymentStatus?: string;
  readonly dateRange?: SecurityAnalyticsDateRange;
  readonly searchQuery?: string;
  readonly page?: number;
  readonly limit?: number;
  readonly sortBy?: string;
  readonly sortOrder?: 'asc' | 'desc';
  readonly startDate?: string;
  readonly endDate?: string;
}

export interface SecurityAnalyticsExportInput extends SecurityAnalyticsFilterInput {
  readonly exportFormat?: 'CSV' | 'JSON';
  readonly format?: 'excel' | 'pdf' | 'csv' | 'print' | 'download' | 'json';
  readonly filters?: SecurityAnalyticsFilterInput;
}

export interface SecurityAnalyticsReportOverview {
  readonly blockedAttempts24h: number;
  readonly mfaAdoptionPercent: number;
  readonly generatedAt: string;
  readonly kpis: SecurityOverviewAggregateResult['kpis'];
  readonly auditTrends: SecurityOverviewAggregateResult['auditTrends'];
  readonly items: SecurityOverviewAggregateResult['items'];
  readonly totalCount: number;
  readonly page: number;
  readonly limit: number;
  readonly filterOptions: SecurityOverviewAggregateResult['filterOptions'];
}

export interface SecurityAnalyticsExportResult {
  readonly exportedAt: string;
  readonly format: 'CSV' | 'JSON';
  readonly message: string;
  readonly report: SecurityAnalyticsReportOverview;
}

function normalizeSentinel(value?: string): string | undefined {
  if (!value || value === 'ALL' || value.trim() === '') return undefined;
  return value.trim();
}

function resolveDateBounds(filter: SecurityAnalyticsFilterInput): { startDate?: string; endDate?: string } {
  if (filter.startDate || filter.endDate) {
    return { startDate: filter.startDate, endDate: filter.endDate };
  }
  const now = new Date();
  switch (filter.dateRange) {
    case 'TODAY':
    case 'today': {
      const start = new Date(now);
      start.setUTCHours(0, 0, 0, 0);
      return { startDate: start.toISOString(), endDate: now.toISOString() };
    }
    case 'THIS_WEEK':
    case 'last_7_days':
      return { startDate: new Date(now.getTime() - 7 * 86_400_000).toISOString(), endDate: now.toISOString() };
    case 'THIS_MONTH':
    case 'LAST_30_DAYS':
    case 'last_30_days':
      return { startDate: new Date(now.getTime() - 30 * 86_400_000).toISOString(), endDate: now.toISOString() };
    case 'LAST_MONTH': {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0));
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999));
      return { startDate: start.toISOString(), endDate: end.toISOString() };
    }
    case 'LAST_90_DAYS':
    case 'last_90_days':
      return { startDate: new Date(now.getTime() - 90 * 86_400_000).toISOString(), endDate: now.toISOString() };
    case 'THIS_YEAR':
    case 'this_year': {
      const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0));
      return { startDate: start.toISOString(), endDate: now.toISOString() };
    }
    case 'ALL_TIME':
    case 'all_time':
    default:
      return {};
  }
}

/**
 * Application service for superadmin security posture analytics and exports.
 * Intent: Enforce actor authorization, validate filter ranges, and compute MFA adoption, failed attempts, and audit overview.
 * Edge Cases: Rejects inverted date ranges; returns 0% MFA adoption when totalUsers is 0.
 * Side Effects: None (read-only analytics computation).
 * AI Notes: Never imports TypeORM entities directly (Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsSecurityReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsSecurityReportsReadRepository) {}

  /**
   * @description Computes security posture analytics metrics and paginated security event overview from PostgreSQL.
   * @param actor - Verified superadmin actor context.
   * @param filter - Optional dateRange/ISO-8601 date bounds, tenant/severity filters, and pagination.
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

    const { startDate, endDate } = resolveDateBounds(filter);
    const repoFilter: SecurityPostureFilter = {
      libraryId: normalizeSentinel(filter.libraryId),
      adminId: normalizeSentinel(filter.adminId),
      branchId: normalizeSentinel(filter.branchId),
      plan: normalizeSentinel(filter.plan),
      paymentStatus: normalizeSentinel(filter.paymentStatus),
      startDate,
      endDate,
      status: normalizeSentinel(filter.status),
      searchQuery: filter.searchQuery?.trim() || undefined,
      page: filter.page ?? 1,
      limit: filter.limit ?? 10,
      sortBy: filter.sortBy ?? 'timestamp',
      sortOrder: filter.sortOrder ?? 'desc',
    };

    const aggregate =
      this.readRepository && typeof this.readRepository.getSecurityOverviewData === 'function'
        ? await this.readRepository.getSecurityOverviewData(repoFilter)
        : undefined;

    const { blockedAttempts24h, mfaUsers, totalUsers } =
      aggregate?.posture ??
      (await this.readRepository?.getSecurityPostureMetrics(repoFilter)) ?? {
        blockedAttempts24h: 0,
        mfaUsers: 0,
        totalUsers: 0,
      };
    const mfaAdoptionPercent = totalUsers > 0 ? Number(((mfaUsers / totalUsers) * 100).toFixed(1)) : 0;

    return {
      blockedAttempts24h,
      mfaAdoptionPercent,
      generatedAt: new Date().toISOString(),
      kpis: aggregate?.kpis ?? {
        totalLogins: 0,
        failedLogins: blockedAttempts24h,
        lockedAccounts: 0,
        permissionChanges: 0,
        dataExports: 0,
        suspiciousActivities: 0,
        threatDistribution: [],
      },
      auditTrends: aggregate?.auditTrends ?? [],
      items: aggregate?.items ?? [],
      totalCount: aggregate?.totalCount ?? 0,
      page: aggregate?.page ?? (filter.page ?? 1),
      limit: aggregate?.limit ?? (filter.limit ?? 10),
      filterOptions: aggregate?.filterOptions ?? {
        libraries: [],
        branches: [],
        plans: [],
        statuses: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
        paymentStatuses: [],
        admins: [],
      },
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
      message: `Exported ${report.items.length} security events as ${resolvedFormat}`,
      report,
    };
  }
}
