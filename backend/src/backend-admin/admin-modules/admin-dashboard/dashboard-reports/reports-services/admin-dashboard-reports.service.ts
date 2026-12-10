// RESPONSIBILITY: Service orchestrating dashboard analytics reports.
// FLOW: AdminDashboardReportsQueryController -> AdminDashboardReportsService -> DataSource | AdminDashboardReportsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { ADMIN_DASHBOARD_REPORT_RANGES } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-constants/admin-dashboard-reports.constants.js';
import {
  AdminDashboardReportsDatabaseUnavailableException,
  AdminDashboardReportsTransactionFailedException,
  AdminDashboardReportsValidationException,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-exceptions/admin-dashboard-reports.exceptions.js';
import { AdminDashboardReportsRepository } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-repositories/admin-dashboard-reports.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminDashboardReportRange,
  AdminDashboardReportsDomain,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-domain/admin-dashboard-reports.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-dashboard-reports.service implementation.
 */
@Injectable()
export class AdminDashboardReportsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminDashboardReportsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminDashboardReportsValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminDashboardReportsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async getReports(
    libraryId?: string,
    branchId?: string,
    range?: string,
  ): Promise<ApiSuccess<AdminDashboardReportsDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const normRange = (range?.trim() || 'thisMonth') as AdminDashboardReportRange;
    if (!(ADMIN_DASHBOARD_REPORT_RANGES as readonly string[]).includes(normRange)) {
      throw new AdminDashboardReportsValidationException('range must be thisMonth, last3Months, or thisYear');
    }

    const ds = this.assertDb();
    try {
      const data = await this.repository.getReports(ds.manager, validLibraryId, normRange, validBranchId);
      return { success: true, message: 'ADMIN.DASHBOARD_REPORTS_GENERATED', data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminDashboardReportsTransactionFailedException();
    }
  }
}
