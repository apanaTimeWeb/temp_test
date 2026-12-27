// RESPONSIBILITY: Service for seat gap & estimated revenue loss report with strict UUID, calendar-date validation, and safe error mapping.
// FLOW: AdminAccountingSeatGapReportQueryController -> AdminAccountingSeatGapReportService -> DataSource -> Repository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ADMIN_ACCOUNTING_SEAT_GAP_MESSAGES,
  AdminSeatGapReportStatus,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-constants/admin-accounting-seat-gap-report.constants.js';
import {
  AdminAccountingSeatGapDatabaseUnavailableException,
  AdminAccountingSeatGapInvalidDateRangeException,
  AdminAccountingSeatGapTransactionFailedException,
  AdminAccountingSeatGapValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/admin-accounting-seat-gap-report.exceptions.js';
import { AdminAccountingSeatGapReportRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-repositories/admin-accounting-seat-gap-report.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminAccountingSeatGapRangePreset,
  AdminAccountingSeatGapStatus,
  AdminAccountingSeatGapSummaryDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-domain/admin-accounting-seat-gap-report.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

@Injectable()
export class AdminAccountingSeatGapReportService {
  private readonly logger = new Logger(AdminAccountingSeatGapReportService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminAccountingSeatGapReportRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminAccountingSeatGapValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminAccountingSeatGapDatabaseUnavailableException();
    return this.dataSource;
  }

  private assertDate(val: string | undefined, field: string): string | undefined {
    const t = val?.trim();
    if (!t) return undefined;
    if (!isValidCalendarDate(t)) throw new AdminAccountingSeatGapValidationException(`Valid ${field} (YYYY-MM-DD) is required`);
    return t;
  }

  /** Generates a tenant/branch-scoped seat gap and estimated revenue loss report. */
  async getSeatGapReport(
    libraryId?: string,
    branchId?: string,
    shift?: string,
    status?: string,
    search?: string,
    startDate?: string,
    endDate?: string,
    range?: AdminAccountingSeatGapRangePreset,
    page?: number,
    limit?: number,
  ): Promise<ApiSuccess<AdminAccountingSeatGapSummaryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validShift = shift?.trim() && shift.trim().toLowerCase() !== 'all' ? shift.trim() : undefined;
    const validSearch = search?.trim() || undefined;
    const validStartDate = this.assertDate(startDate, 'startDate');
    const validEndDate = this.assertDate(endDate, 'endDate');
    if (range !== undefined && !['today', 'week', 'month', 'last_30_days'].includes(range)) {
      throw new AdminAccountingSeatGapValidationException('range must be today, week, month, or last_30_days');
    }
    if (validStartDate && validEndDate && validStartDate > validEndDate) {
      throw new AdminAccountingSeatGapInvalidDateRangeException();
    }

    let validStatus: AdminAccountingSeatGapStatus | undefined;
    const normStatus = status?.trim().toLowerCase();
    if (normStatus && normStatus !== 'all') {
      if (normStatus !== AdminSeatGapReportStatus.VACANT && normStatus !== AdminSeatGapReportStatus.MAINTENANCE) {
        throw new AdminAccountingSeatGapValidationException('status must be all, vacant, or maintenance');
      }
      validStatus = normStatus;
    }

    const safeLimit = limit !== undefined ? Math.min(500, Math.max(1, Math.trunc(Number(limit)))) : 500;
    const safePage = page !== undefined ? Math.max(1, Math.trunc(Number(page))) : 1;
    if (!Number.isFinite(safeLimit) || !Number.isFinite(safePage)) {
      throw new AdminAccountingSeatGapValidationException('page and limit must be positive integers');
    }
    const offset = (safePage - 1) * safeLimit;
    const ds = this.assertDb();
    try {
      const report = await this.repository.getSeatGapReport(
        ds.manager, validLibraryId, validBranchId, validShift, validStatus, validSearch, validStartDate, validEndDate, range, safeLimit, offset,
      );
      const total = report.totalMatchingSeats ?? report.totalGapSeats;
      const totalPages = Math.ceil(total / safeLimit);
      return {
        success: true,
        message: ADMIN_ACCOUNTING_SEAT_GAP_MESSAGES.GENERATED,
        data: report,
        meta: {
          total,
          page: safePage,
          limit: safeLimit,
          totalPages,
          hasNextPage: safePage < totalPages,
          hasPrevPage: safePage > 1,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      const rec = err as { code?: unknown; driverError?: { code?: unknown } } | null;
      const code = typeof rec?.code === 'string' ? rec.code : typeof rec?.driverError?.code === 'string' ? rec.driverError.code : undefined;
      if (code === '22P02' || code === '22003' || code === '22007' || code === '22008') {
        throw new AdminAccountingSeatGapValidationException('Invalid identifier or date parameter');
      }
      this.logger.error(JSON.stringify({ event: 'admin_accounting_seat_gap_report_unexpected_error', errorName: err instanceof Error ? err.name : typeof err, pgCode: code ?? null }));
      throw new AdminAccountingSeatGapTransactionFailedException();
    }
  }
}
