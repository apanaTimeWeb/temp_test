// RESPONSIBILITY: Service orchestrating manager dashboard reports with tenant/branch/range validation.
// FLOW: ManagerDashboardReportsQueryController -> ManagerDashboardReportsService -> DataSource | ManagerDashboardReportsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { MANAGER_DASHBOARD_REPORT_RANGES } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-constants/manager-dashboard-reports.constants.js';
import {
  ManagerDashboardReportsDatabaseUnavailableException,
  ManagerDashboardReportsTransactionFailedException,
  ManagerDashboardReportsValidationException,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-exceptions/manager-dashboard-reports.exceptions.js';
import { ManagerDashboardReportsRepository } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerDashboardReportRange,
  ManagerDashboardReportsDomain,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-domain/manager-dashboard-reports.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-dashboard-reports.service implementation.
 */
@Injectable()
export class ManagerDashboardReportsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerDashboardReportsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerDashboardReportsValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerDashboardReportsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async getReports(
    libraryId?: string,
    branchId?: string,
    range?: string,
    customWindow?: { startDate?: string; endDate?: string },
  ): Promise<ApiSuccess<ManagerDashboardReportsDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const normRange = (range?.trim() || 'This Month') as ManagerDashboardReportRange;
    if (!(MANAGER_DASHBOARD_REPORT_RANGES as readonly string[]).includes(normRange)) {
      throw new ManagerDashboardReportsValidationException('range must be This Week, This Month, or Last 30 Days');
    }
    const startDate = customWindow?.startDate?.trim() || undefined;
    const endDate = customWindow?.endDate?.trim() || undefined;
    if (startDate && endDate && startDate > endDate) {
      throw new ManagerDashboardReportsValidationException('startDate must not be after endDate');
    }

    const ds = this.assertDb();
    try {
      const data = await this.repository.getReports(ds.manager, validLibraryId, normRange, validBranchId, {
        startDate,
        endDate,
      });
      return {
        success: true,
        message: 'MANAGER.DASHBOARD_REPORTS_GENERATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerDashboardReportsTransactionFailedException();
    }
  }
}
