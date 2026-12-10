// RESPONSIBILITY: Service for seat gap & estimated revenue loss report.
// FLOW: AdminAccountingSeatGapReportQueryController -> AdminAccountingSeatGapReportService -> DataSource | AdminAccountingSeatGapReportRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  AdminAccountingSeatGapDatabaseUnavailableException,
  AdminAccountingSeatGapTransactionFailedException,
  AdminAccountingSeatGapValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/admin-accounting-seat-gap-report.exceptions.js';
import { AdminAccountingSeatGapReportRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-repositories/admin-accounting-seat-gap-report.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminAccountingSeatGapStatus,
  AdminAccountingSeatGapSummaryDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-domain/admin-accounting-seat-gap-report.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-accounting-seat-gap-report.service implementation.
 */
@Injectable()
export class AdminAccountingSeatGapReportService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminAccountingSeatGapReportRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) {
      throw new AdminAccountingSeatGapValidationException(`Valid ${field} UUID is required`);
    }
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminAccountingSeatGapDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async getSeatGapReport(
    libraryId?: string,
    branchId?: string,
    shift?: string,
    status?: string,
  ): Promise<ApiSuccess<AdminAccountingSeatGapSummaryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validShift = shift?.trim() && shift.trim().toLowerCase() !== 'all' ? shift.trim() : undefined;

    let validStatus: AdminAccountingSeatGapStatus | undefined;
    const normStatus = status?.trim().toLowerCase();
    if (normStatus && normStatus !== 'all') {
      if (normStatus !== 'vacant' && normStatus !== 'maintenance') {
        throw new AdminAccountingSeatGapValidationException('status must be all, vacant, or maintenance');
      }
      validStatus = normStatus;
    }

    const ds = this.assertDb();
    try {
      const report = await this.repository.getSeatGapReport(
        ds.manager,
        validLibraryId,
        validBranchId,
        validShift,
        validStatus,
      );
      return {
        success: true,
        message: 'ADMIN.SEAT_GAP_REPORT_GENERATED',
        data: report,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminAccountingSeatGapTransactionFailedException();
    }
  }
}
