// RESPONSIBILITY: Application service for analytics-usage-reports: enforces RBAC, validates date filters, and orchestrates SuperadminAnalyticsUsageReportsReadRepository.
// FLOW: Controllers -> SuperadminAnalyticsUsageReportsService -> SuperadminAnalyticsUsageReportsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS,
  SUPERADMIN_ANALYTICS_USAGE_REPORTS_PERMISSIONS,
  type SuperadminAnalyticsUsageReportsExportFormat,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-constants/superadmin-analytics-usage-reports-constants.js';
import type { SuperadminAnalyticsUsageReportsCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-command-response.dto.js';
import type { SuperadminAnalyticsUsageReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-filter.dto.js';
import type { SuperadminAnalyticsUsageReportsUsageReportExportRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-usage-report-export-request.dto.js';
import type { SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-dto/superadmin-analytics-usage-reports-usage-report-overview-response.dto.js';
import {
  SuperadminAnalyticsUsageReportsInternalException,
  SuperadminAnalyticsUsageReportsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.js';
import {
  SuperadminAnalyticsUsageReportsReadRepository,
  type UsageMetricsFilter,
  type UsageOverviewAggregateResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-read.repository.js';

export interface SuperadminUsageReportsActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}

function normalizeSentinel(value?: string): string | undefined {
  if (!value || value === 'ALL' || value.trim() === '') return undefined;
  return value.trim();
}

function resolveDateBounds(filter?: Pick<SuperadminAnalyticsUsageReportsFilterDto, 'startDate' | 'endDate' | 'dateRange'>): {
  startDate?: string;
  endDate?: string;
} {
  if (filter?.startDate || filter?.endDate) {
    return { startDate: filter.startDate, endDate: filter.endDate };
  }
  const now = new Date();
  switch (filter?.dateRange) {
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
 * Application service for superadmin platform usage analytics and report export.
 */
@Injectable()
export class SuperadminAnalyticsUsageReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsUsageReportsReadRepository) {}

  /**
   * Computes usage analytics overview metrics and paginated tenant telemetry for the verified superadmin actor.
   */
  async getReport(
    actor: SuperadminUsageReportsActor,
    filter?: Partial<SuperadminAnalyticsUsageReportsFilterDto>,
  ): Promise<SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_ANALYTICS_USAGE_REPORTS_PERMISSIONS.VIEW,
      SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS.FORBIDDEN,
    );

    if (filter?.startDate && filter?.endDate) {
      const startMs = Date.parse(filter.startDate);
      const endMs = Date.parse(filter.endDate);
      if (Number.isNaN(startMs) || Number.isNaN(endMs) || startMs > endMs) {
        throw new SuperadminAnalyticsUsageReportsValidationException(
          'startDate must be earlier than or equal to endDate',
        );
      }
    }

    if (!this.readRepository) {
      throw new SuperadminAnalyticsUsageReportsInternalException(
        'Usage analytics read repository is not available',
      );
    }

    const { startDate, endDate } = resolveDateBounds(filter);
    const repoFilter: UsageMetricsFilter = {
      libraryId: normalizeSentinel(filter?.libraryId),
      adminId: normalizeSentinel(filter?.adminId),
      branchId: normalizeSentinel(filter?.branchId),
      startDate,
      endDate,
      status: normalizeSentinel(filter?.status),
      plan: normalizeSentinel(filter?.plan),
      paymentStatus: normalizeSentinel(filter?.paymentStatus),
      searchQuery: filter?.searchQuery?.trim() || undefined,
      page: filter?.page ?? 1,
      limit: filter?.limit ?? 10,
      sortBy: filter?.sortBy ?? 'apiCalls',
      sortOrder: filter?.sortOrder ?? 'desc',
    };

    const aggregate: UsageOverviewAggregateResult | undefined =
      typeof this.readRepository.getUsageOverviewData === 'function'
        ? await this.readRepository.getUsageOverviewData(repoFilter)
        : undefined;

    const { totalApiCalls30d, databaseBytes } =
      aggregate?.raw ??
      (await this.readRepository.getUsageMetrics({
        startDate,
        endDate,
      }));
    const totalStorageUsedGb = Number((databaseBytes / (1024 * 1024 * 1024)).toFixed(3));

    return {
      totalApiCalls30d,
      totalStorageUsedGb,
      generatedAt: new Date().toISOString(),
      kpis: aggregate?.kpis ?? {
        totalMembers: 0,
        totalStaff: 0,
        activeBranches: 0,
        storageUsedGb: totalStorageUsedGb,
        storageQuotaGb: 100,
        apiCallsCount: totalApiCalls30d,
        smsConsumed: 0,
        whatsappConsumed: 0,
        consumptionBreakdown: [],
      },
      usageTrends: aggregate?.usageTrends ?? [],
      items: aggregate?.items ?? [],
      totalCount: aggregate?.totalCount ?? 0,
      page: aggregate?.page ?? (filter?.page ?? 1),
      limit: aggregate?.limit ?? (filter?.limit ?? 10),
      filterOptions: aggregate?.filterOptions ?? {
        libraries: [],
        branches: [],
        plans: [],
        statuses: ['ACTIVE', 'PROVISIONING', 'SUSPENDED', 'DORMANT'],
        paymentStatuses: ['PAID', 'PENDING', 'OVERDUE'],
        admins: [],
      },
    };
  }

  /**
   * Generates a synchronous usage analytics export payload with awaited metrics.
   */
  async exportReport(
    actor: SuperadminUsageReportsActor,
    request?: SuperadminAnalyticsUsageReportsUsageReportExportRequestDto,
  ): Promise<SuperadminAnalyticsUsageReportsCommandResponseDto> {
    const mergedFilter: Partial<SuperadminAnalyticsUsageReportsFilterDto> = {
      ...(request?.filters ?? {}),
      libraryId: request?.libraryId ?? request?.filters?.libraryId,
      adminId: request?.filters?.adminId,
      branchId: request?.filters?.branchId,
      startDate: request?.startDate ?? request?.filters?.startDate,
      endDate: request?.endDate ?? request?.filters?.endDate,
      dateRange: request?.filters?.dateRange,
      status: request?.filters?.status,
      plan: request?.filters?.plan,
      paymentStatus: request?.filters?.paymentStatus,
      searchQuery: request?.filters?.searchQuery,
      page: 1,
      limit: 100,
    };
    const report = await this.getReport(actor, mergedFilter);
    const format: SuperadminAnalyticsUsageReportsExportFormat =
      request?.exportFormat ?? (request?.format === 'json' || request?.format === 'download' ? 'JSON' : 'CSV');

    await this.readRepository?.recordExportAudit?.({
      actorId: actor.actorId,
      libraryId: normalizeSentinel(mergedFilter.libraryId),
      format,
      recordCount: report.items?.length ?? 0,
    });

    return {
      exportedAt: new Date().toISOString(),
      format,
      message: `Exported ${report.items?.length ?? 0} usage records as ${format}`,
      report,
    };
  }
}
