// RESPONSIBILITY: Service orchestrating dashboard analytics reports with strict validation and safe error mapping.
// FLOW: AdminDashboardReportsQueryController -> AdminDashboardReportsService -> DataSource | AdminDashboardReportsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ADMIN_DASHBOARD_REPORT_RANGES,
  ADMIN_DASHBOARD_REPORTS_MESSAGES,
  ADMIN_DASHBOARD_REPORTS_UUID_REGEX,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-constants/admin-dashboard-reports.constants.js';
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

function getPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  return rec.driverError && typeof rec.driverError.code === 'string' ? rec.driverError.code : undefined;
}

@Injectable()
export class AdminDashboardReportsService {
  private readonly logger = new Logger(AdminDashboardReportsService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminDashboardReportsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_DASHBOARD_REPORTS_UUID_REGEX.test(t)) {
      throw new AdminDashboardReportsValidationException(`Valid ${field} UUID is required`, [
        { field, message: `${field} must be a valid UUID` },
      ]);
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminDashboardReportsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  private rethrowMappedError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = getPgErrorCode(err);
    const errName = err instanceof Error ? err.name : typeof err;
    this.logger.error(`DASHBOARD_REPORTS_DB_ERROR name=${errName} pgCode=${code ?? 'none'}`);
    if (code === '22P02' || code === '22007' || code === '22008') {
      throw new AdminDashboardReportsValidationException('Invalid parameter format for dashboard reports');
    }
    throw new AdminDashboardReportsTransactionFailedException();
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
      throw new AdminDashboardReportsValidationException('range must be thisMonth, last3Months, or thisYear', [
        { field: 'range', message: `range must be one of: ${ADMIN_DASHBOARD_REPORT_RANGES.join(', ')}` },
      ]);
    }

    const ds = this.assertDb();
    try {
      // Use a single REPEATABLE READ snapshot when transactions are available so all 4 queries share one consistent read view & NOW() timestamp.
      const data = typeof ds.transaction === 'function'
        ? await ds.transaction('REPEATABLE READ', (manager) =>
            this.repository.getReports(manager, validLibraryId, normRange, validBranchId),
          )
        : await this.repository.getReports(ds.manager, validLibraryId, normRange, validBranchId);
      return {
        success: true,
        message: ADMIN_DASHBOARD_REPORTS_MESSAGES.GENERATED,
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }
}
