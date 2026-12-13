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
import { SuperadminAnalyticsUsageReportsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-repositories/superadmin-analytics-usage-reports-read.repository.js';

export interface SuperadminUsageReportsActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}

/**
 * Application service for superadmin platform usage analytics and report export.
 */
@Injectable()
export class SuperadminAnalyticsUsageReportsService {
  constructor(@Optional() private readonly readRepository?: SuperadminAnalyticsUsageReportsReadRepository) {}

  /**
   * Computes usage analytics overview metrics for the verified superadmin actor.
   */
  async getReport(
    actor: SuperadminUsageReportsActor,
    filter?: Pick<SuperadminAnalyticsUsageReportsFilterDto, 'startDate' | 'endDate'>,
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

    const { totalApiCalls30d, databaseBytes } = await this.readRepository.getUsageMetrics({
      startDate: filter?.startDate,
      endDate: filter?.endDate,
    });
    const totalStorageUsedGb = Number((databaseBytes / (1024 * 1024 * 1024)).toFixed(3));
    return {
      totalApiCalls30d,
      totalStorageUsedGb,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Generates a synchronous usage analytics export payload with awaited metrics.
   */
  async exportReport(
    actor: SuperadminUsageReportsActor,
    request?: SuperadminAnalyticsUsageReportsUsageReportExportRequestDto,
  ): Promise<SuperadminAnalyticsUsageReportsCommandResponseDto> {
    const report = await this.getReport(actor, request);
    const format: SuperadminAnalyticsUsageReportsExportFormat = request?.exportFormat ?? 'CSV';
    return {
      exportedAt: new Date().toISOString(),
      format,
      report,
    };
  }
}
