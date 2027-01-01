// RESPONSIBILITY: Service orchestrating daily attendance reads, bounded CSV export, mark, bulk-mark, and audit logs.
// FLOW: ManagerAttendanceDailyControllers -> ManagerAttendanceDailyService -> Read/Write Repos -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  MANAGER_ATTENDANCE_DAILY_EXPORT_PAGE_SIZE,
  MANAGER_ATTENDANCE_DAILY_MAX_EXPORT_ROWS,
  MANAGER_ATTENDANCE_DAILY_MESSAGES,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';
import {
  ManagerAttendanceDailyConflictException,
  ManagerAttendanceDailyDatabaseUnavailableException,
  ManagerAttendanceDailyForbiddenException,
  ManagerAttendanceDailyTransactionFailedException,
  ManagerAttendanceDailyValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-exceptions/manager-attendance-daily.exceptions.js';
import { escapeCsvCell } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-mappers/manager-attendance-daily.mapper.js';
import { recordDailyAttendanceAudit } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily-audit.helper.js';
import { ManagerAttendanceDailyReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily-read.repository.js';
import { ManagerAttendanceDailyRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAttendanceDailyRecordDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-domain/manager-attendance-daily.domain.js';
import type {
  BulkMarkManagerDailyAttendanceDto,
  ManagerAttendanceDailyQueryDto,
  MarkManagerDailyAttendanceDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-dto/manager-attendance-daily.dto.js';
import type {
  ManagerAttendanceDailyActorContext,
  ManagerAttendanceDailyExportResult,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-types/manager-attendance-daily.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/;

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

/**
 * Orchestrates tenant/branch-scoped daily attendance queries, bounded exports, single/bulk marking, and redacted audit logging.
 */
@Injectable()
export class ManagerAttendanceDailyService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: ManagerAttendanceDailyReadRepository,
    private readonly repository: ManagerAttendanceDailyRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) throw new ManagerAttendanceDailyValidationException(`Valid ${field} UUID is required`);
    return trimmed;
  }

  private assertValidDate(raw: string | undefined, field: string): string | null {
    if (!raw?.trim()) return null;
    const match = DATE_PREFIX_RE.exec(raw.trim());
    if (!match) throw new ManagerAttendanceDailyValidationException(`Valid ${field} date is required`);
    const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
      throw new ManagerAttendanceDailyValidationException(`Invalid calendar date for ${field}`);
    }
    return `${match[1]}-${match[2]}-${match[3]}`;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new ManagerAttendanceDailyDatabaseUnavailableException();
    return this.dataSource;
  }

  private resolveBranchId(requested: string | undefined, actor?: ManagerAttendanceDailyActorContext): string | undefined {
    const reqBranch = requested?.trim() ? this.assertUuid(requested, 'branchId') : undefined;
    const jwtBranch = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    if (jwtBranch && reqBranch && jwtBranch !== reqBranch) {
      throw new ManagerAttendanceDailyForbiddenException('Requested branchId is outside JWT branch scope.');
    }
    return jwtBranch ?? reqBranch;
  }

  private mapError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractPgCode(err);
    if (code === '23505') throw new ManagerAttendanceDailyConflictException('Duplicate daily attendance record conflict.');
    if (code === '22P02' || code === '22001' || code === '23503') {
      throw new ManagerAttendanceDailyValidationException('Invalid input or reference format.');
    }
    throw new ManagerAttendanceDailyTransactionFailedException();
  }

  async listBranchShifts(
    libraryId: string | undefined,
    branchId?: string,
    actor?: ManagerAttendanceDailyActorContext,
  ): Promise<ApiSuccess<Array<{ id: string; name: string; startTime: string; endTime: string }>>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const scopedBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try {
      const data = await this.readRepository.listBranchShifts(ds.manager, validLibraryId, scopedBranchId);
      return { success: true, message: MANAGER_ATTENDANCE_DAILY_MESSAGES.LISTED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Lists paginated daily attendance records scoped to verified JWT libraryId and branch scope.
   */
  async listDailyAttendance(libraryId: string | undefined, query: ManagerAttendanceDailyQueryDto, actor?: ManagerAttendanceDailyActorContext): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const explicitDate = this.assertValidDate(query.date, 'date');
    const ds = this.assertDb();
    try {
      const clock = await this.readRepository.resolveTenantBusinessClock(ds.manager, validLibraryId);
      const targetDate = explicitDate ?? clock.businessDate;
      const result = await this.readRepository.listDailyAttendance(ds.manager, validLibraryId, { branchId: validBranchId, date: targetDate, shiftId: query.shiftId, status: query.status, page: query.page, limit: query.limit });
      const items = result.items.map((item) => ({ ...item, businessDate: clock.businessDate, businessTime: clock.businessTime }));
      return {
        success: true,
        message: MANAGER_ATTENDANCE_DAILY_MESSAGES.LISTED,
        data: items,
        meta: buildPaginationMeta(result.total, result.page, result.limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Exports filtered daily attendance register as bounded, formula-safe RFC 4180 CSV.
   */
  async exportCsv(libraryId: string | undefined, query: ManagerAttendanceDailyQueryDto, actor?: ManagerAttendanceDailyActorContext): Promise<ApiSuccess<ManagerAttendanceDailyExportResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const explicitDate = this.assertValidDate(query.date, 'date');
    const ds = this.assertDb();
    try {
      const targetDate = explicitDate ?? (await this.readRepository.resolveTenantBusinessClock(ds.manager, validLibraryId)).businessDate;
      const rows: ManagerAttendanceDailyRecordDomain[] = [];
      let totalMatching = 0;
      let page = 1;
      while (rows.length < MANAGER_ATTENDANCE_DAILY_MAX_EXPORT_ROWS) {
        const batch = await this.readRepository.listDailyAttendance(ds.manager, validLibraryId, { branchId: validBranchId, date: targetDate, shiftId: query.shiftId, status: query.status, page, limit: MANAGER_ATTENDANCE_DAILY_EXPORT_PAGE_SIZE });
        totalMatching = batch.total;
        rows.push(...batch.items);
        if (batch.items.length < MANAGER_ATTENDANCE_DAILY_EXPORT_PAGE_SIZE || rows.length >= batch.total) break;
        page += 1;
      }
      const bounded = rows.slice(0, MANAGER_ATTENDANCE_DAILY_MAX_EXPORT_ROWS);
      const truncated = totalMatching > bounded.length || rows.length > bounded.length;
      const header = ['Smart ID', 'Name', 'Shift', 'Seat', 'Date', 'Status', 'In Time', 'Out Time'].join(',');
      const lines = bounded.map((r) => [escapeCsvCell(r.smartId), escapeCsvCell(r.studentName), escapeCsvCell(r.shift), escapeCsvCell(r.seat), escapeCsvCell(r.attendanceDate), escapeCsvCell(r.status), escapeCsvCell(r.inTime ?? ''), escapeCsvCell(r.outTime ?? '')].join(','));
      return { success: true, message: MANAGER_ATTENDANCE_DAILY_MESSAGES.EXPORTED, data: { filename: `manager-attendance-${targetDate}.csv`, csv: [header, ...lines].join('\n'), count: bounded.length, totalMatching, truncated }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically marks or updates daily attendance for a single member with redacted audit log.
   */
  async markAttendance(libraryId: string | undefined, dto: MarkManagerDailyAttendanceDto, actor?: ManagerAttendanceDailyActorContext): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const explicitDate = this.assertValidDate(dto.date, 'date');
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const clock = await this.readRepository.resolveTenantBusinessClock(em, validLibraryId);
        const targetDate = explicitDate ?? clock.businessDate;
        if (targetDate > clock.businessDate) {
          throw new ManagerAttendanceDailyValidationException('Cannot mark attendance for a future date');
        }
        const outcome = await this.repository.markAttendance(em, validLibraryId, dto, targetDate, clock, jwtBranchId);
        await recordDailyAttendanceAudit(em, {
          libraryId: validLibraryId, actorId: validActorId, actorRole, requestId, operation: 'DAILY_ATTENDANCE_MARKED',
          resourceId: outcome.record.id, oldValue: outcome.previousStatus ? { status: outcome.previousStatus } : null,
          newValue: { memberId: outcome.record.memberId, attendanceDate: outcome.record.attendanceDate, status: outcome.record.status },
          detail: `Daily attendance marked ${outcome.record.status} for ${outcome.record.smartId}`,
        });
        return outcome.record;
      });
      return { success: true, message: MANAGER_ATTENDANCE_DAILY_MESSAGES.MARKED, data, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically bulk-marks daily attendance records (max 200) inside one transaction with redacted audit log.
   */
  async bulkMarkAttendance(libraryId: string | undefined, dto: BulkMarkManagerDailyAttendanceDto, actor?: ManagerAttendanceDailyActorContext): Promise<ApiSuccess<ManagerAttendanceDailyRecordDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const clock = await this.readRepository.resolveTenantBusinessClock(em, validLibraryId);
        const results: ManagerAttendanceDailyRecordDomain[] = [];
        for (const rec of dto.records) {
          const targetDate = this.assertValidDate(rec.date, 'date') ?? clock.businessDate;
          if (targetDate > clock.businessDate) {
            throw new ManagerAttendanceDailyValidationException('Cannot mark attendance for a future date');
          }
          const outcome = await this.repository.markAttendance(em, validLibraryId, rec, targetDate, clock, jwtBranchId);
          results.push(outcome.record);
        }
        await recordDailyAttendanceAudit(em, {
          libraryId: validLibraryId, actorId: validActorId, actorRole, requestId, operation: 'DAILY_ATTENDANCE_BULK_MARKED',
          resourceId: requestId, oldValue: null, newValue: { count: results.length },
          detail: `Bulk daily attendance marked for ${results.length} members`,
        });
        return results;
      });
      return { success: true, message: MANAGER_ATTENDANCE_DAILY_MESSAGES.BULK_MARKED, data, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }
}
