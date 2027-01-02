// RESPONSIBILITY: Service orchestrating tenant/branch-scoped monthly attendance history summaries and bounded CSV export.
// FLOW: ManagerAttendanceMonthlyHistoryQueryController -> Service -> Repository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { queryActiveBranchShifts, type ActiveBranchShiftItem } from '@/core/utils/branch-shifts.utils.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  MANAGER_MONTHLY_HISTORY_EXPORT_PAGE_SIZE,
  MANAGER_MONTHLY_HISTORY_MAX_EXPORT_ROWS,
  MANAGER_MONTHLY_HISTORY_MESSAGES,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-constants/manager-attendance-monthly-history.constants.js';
import {
  ManagerAttendanceMonthlyHistoryDatabaseUnavailableException,
  ManagerAttendanceMonthlyHistoryForbiddenException,
  ManagerAttendanceMonthlyHistoryTransactionFailedException,
  ManagerAttendanceMonthlyHistoryValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-exceptions/manager-attendance-monthly-history.exceptions.js';
import { escapeCsvCell } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-mappers/manager-attendance-monthly-history.mapper.js';
import { ManagerAttendanceMonthlyHistoryRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-repositories/manager-attendance-monthly-history.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerStudentMonthlyAttendanceDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-domain/manager-attendance-monthly-history.domain.js';
import type { ManagerAttendanceMonthlyHistoryQueryDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-dto/manager-attendance-monthly-history.dto.js';
import type {
  ManagerMonthlyHistoryActorContext,
  ManagerMonthlyHistoryExportResult,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-types/manager-attendance-monthly-history.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

/**
 * Orchestrates read-only monthly attendance calendar summaries and bounded RFC 4180 CSV exports.
 */
@Injectable()
export class ManagerAttendanceMonthlyHistoryService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAttendanceMonthlyHistoryRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) throw new ManagerAttendanceMonthlyHistoryValidationException(`Valid ${field} UUID is required`);
    return trimmed;
  }

  private assertMonth(raw: string | undefined): string | null {
    if (!raw?.trim()) return null;
    const trimmed = raw.trim();
    if (!MONTH_RE.test(trimmed)) throw new ManagerAttendanceMonthlyHistoryValidationException('month must be in YYYY-MM format');
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new ManagerAttendanceMonthlyHistoryDatabaseUnavailableException();
    return this.dataSource;
  }

  private resolveBranchId(requested: string | undefined, actor?: ManagerMonthlyHistoryActorContext): string | undefined {
    const reqBranch = requested?.trim() ? this.assertUuid(requested, 'branchId') : undefined;
    const jwtBranch = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    if (jwtBranch && reqBranch && jwtBranch !== reqBranch) {
      throw new ManagerAttendanceMonthlyHistoryForbiddenException('Requested branchId is outside JWT branch scope.');
    }
    return jwtBranch ?? reqBranch;
  }

  private mapError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractPgCode(err);
    if (code === '22P02' || code === '22001') {
      throw new ManagerAttendanceMonthlyHistoryValidationException('Invalid input format.');
    }
    throw new ManagerAttendanceMonthlyHistoryTransactionFailedException();
  }

  async listBranchShifts(libraryId: string | undefined, branchId?: string, actor?: ManagerMonthlyHistoryActorContext): Promise<ApiSuccess<ActiveBranchShiftItem[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try { return { success: true, message: MANAGER_MONTHLY_HISTORY_MESSAGES.LOADED, data: await queryActiveBranchShifts(ds.manager, validLibraryId, validBranchId), requestId: randomUUID(), statusCode: HttpStatus.OK }; } catch (err) { this.mapError(err); }
  }

  /**
   * Lists paginated monthly attendance summaries scoped to verified JWT libraryId and branch scope.
   */
  async getMonthlySummaries(
    libraryId: string | undefined,
    query: ManagerAttendanceMonthlyHistoryQueryDto,
    actor?: ManagerMonthlyHistoryActorContext,
  ): Promise<ApiSuccess<ManagerStudentMonthlyAttendanceDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const validMemberId = query.memberId?.trim() ? this.assertUuid(query.memberId, 'memberId') : undefined;
    const explicitMonth = this.assertMonth(query.month);
    const ds = this.assertDb();
    try {
      const clock = await this.repository.resolveTenantBusinessClock(ds.manager, validLibraryId);
      const month = explicitMonth ?? clock.businessMonth;
      const startDate = query.startDate?.trim() || undefined;
      const endDate = query.endDate?.trim() || undefined;
      if ((startDate && !endDate) || (!startDate && endDate)) {
        throw new ManagerAttendanceMonthlyHistoryValidationException('Both startDate and endDate are required for custom range');
      }
      if (startDate && endDate) {
        if (startDate > endDate) {
          throw new ManagerAttendanceMonthlyHistoryValidationException('startDate cannot be after endDate');
        }
        const spanDays = Math.floor((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86_400_000) + 1;
        if (!Number.isFinite(spanDays) || spanDays > 93) {
          throw new ManagerAttendanceMonthlyHistoryValidationException('Custom date range cannot exceed 93 days');
        }
      }
      const result = await this.repository.getMonthlySummaries(ds.manager, validLibraryId, {
        branchId: validBranchId,
        memberId: validMemberId,
        smartId: query.smartId,
        month,
        startDate,
        endDate,
        businessDate: clock.businessDate,
        page: query.page,
        limit: query.limit,
      });
      return {
        success: true,
        message: MANAGER_MONTHLY_HISTORY_MESSAGES.LOADED,
        data: result.items,
        meta: buildPaginationMeta(result.total, result.page, result.limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Exports monthly attendance summaries as bounded, formula-safe RFC 4180 CSV.
   */
  async exportCsv(
    libraryId: string | undefined,
    query: ManagerAttendanceMonthlyHistoryQueryDto,
    actor?: ManagerMonthlyHistoryActorContext,
  ): Promise<ApiSuccess<ManagerMonthlyHistoryExportResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const validMemberId = query.memberId?.trim() ? this.assertUuid(query.memberId, 'memberId') : undefined;
    const explicitMonth = this.assertMonth(query.month);
    const startDate = query.startDate?.trim() || undefined;
    const endDate = query.endDate?.trim() || undefined;
    if ((startDate && !endDate) || (!startDate && endDate)) {
      throw new ManagerAttendanceMonthlyHistoryValidationException('Both startDate and endDate are required for custom range');
    }
    if (startDate && endDate) {
      if (startDate > endDate) {
        throw new ManagerAttendanceMonthlyHistoryValidationException('startDate cannot be after endDate');
      }
      const spanDays = Math.floor((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86_400_000) + 1;
      if (!Number.isFinite(spanDays) || spanDays > 93) {
        throw new ManagerAttendanceMonthlyHistoryValidationException('Custom date range cannot exceed 93 days');
      }
    }
    const ds = this.assertDb();
    try {
      const clock = await this.repository.resolveTenantBusinessClock(ds.manager, validLibraryId);
      const month = explicitMonth ?? clock.businessMonth;
      const rows: ManagerStudentMonthlyAttendanceDomain[] = [];
      let totalMatching = 0;
      let page = 1;
      while (rows.length < MANAGER_MONTHLY_HISTORY_MAX_EXPORT_ROWS) {
        const batch = await this.repository.getMonthlySummaries(ds.manager, validLibraryId, {
          branchId: validBranchId,
          memberId: validMemberId,
          smartId: query.smartId,
          month,
          startDate,
          endDate,
          businessDate: clock.businessDate,
          page,
          limit: MANAGER_MONTHLY_HISTORY_EXPORT_PAGE_SIZE,
        });
        totalMatching = batch.total;
        rows.push(...batch.items);
        if (batch.items.length < MANAGER_MONTHLY_HISTORY_EXPORT_PAGE_SIZE || rows.length >= batch.total) break;
        page += 1;
      }
      const bounded = rows.slice(0, MANAGER_MONTHLY_HISTORY_MAX_EXPORT_ROWS);
      const truncated = totalMatching > bounded.length || rows.length > bounded.length;
      const rangeLabel = startDate && endDate ? `${startDate}-to-${endDate}` : month;
      const header = ['Smart ID', 'Name', 'Shift', 'Seat', 'Period', 'Present', 'Absent', 'Late', 'Leave', 'Rate %', 'Study Hours'].join(',');
      const lines = bounded.map((r) => [escapeCsvCell(r.smartId), escapeCsvCell(r.studentName), escapeCsvCell(r.shift), escapeCsvCell(r.seat), escapeCsvCell(r.month), String(r.presentDays), String(r.absentDays), String(r.lateDays), String(r.leaveDays ?? 0), `${r.attendanceRate}%`, String(r.totalStudyHours)].join(','));
      return {
        success: true,
        message: MANAGER_MONTHLY_HISTORY_MESSAGES.EXPORTED,
        data: { filename: `manager-monthly-attendance-${rangeLabel}.csv`, csv: [header, ...lines].join('\n'), count: bounded.length, totalMatching, truncated },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }
}
