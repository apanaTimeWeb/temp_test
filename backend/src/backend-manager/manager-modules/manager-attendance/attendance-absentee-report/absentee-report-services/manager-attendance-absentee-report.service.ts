// RESPONSIBILITY: Service orchestrating manager absentee report reads, bounded CSV export, alerts, excused leave, audit logs, and outbox events.
// FLOW: ManagerAttendanceAbsenteeReportControllers -> Service -> Read/Write Repos -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { queryActiveBranchShifts, type ActiveBranchShiftItem } from '@/core/utils/branch-shifts.utils.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  MANAGER_ABSENTEE_REPORT_EVENTS,
  MANAGER_ABSENTEE_REPORT_EXPORT_PAGE_SIZE,
  MANAGER_ABSENTEE_REPORT_MAX_BATCH_ALERTS,
  MANAGER_ABSENTEE_REPORT_MAX_EXPORT_ROWS,
  MANAGER_ABSENTEE_REPORT_MESSAGES,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-constants/manager-attendance-absentee-report.constants.js';
import {
  ManagerAttendanceAbsenteeReportConflictException,
  ManagerAttendanceAbsenteeReportDatabaseUnavailableException,
  ManagerAttendanceAbsenteeReportForbiddenException,
  ManagerAttendanceAbsenteeReportTransactionFailedException,
  ManagerAttendanceAbsenteeReportValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-exceptions/manager-attendance-absentee-report.exceptions.js';
import { escapeCsvCell } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-mappers/manager-attendance-absentee-report.mapper.js';
import { recordAbsenteeAuditAndOutbox, recordAbsenteeWhatsappLogTx } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report-audit.helper.js';
import { ManagerAttendanceAbsenteeReportReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report-read.repository.js';
import { ManagerAttendanceAbsenteeReportRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAbsenteeReportRowDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-domain/manager-attendance-absentee-report.domain.js';
import type {
  ManagerAbsenteeReportQueryDto,
  NotifyAbsenteeParentDto,
  SetAbsenteeExcusedLeaveDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-dto/manager-attendance-absentee-report.dto.js';
import type {
  ManagerAbsenteeActorContext,
  ManagerAbsenteeExportResult,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-types/manager-attendance-absentee-report.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function extractPgCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  if (rec.driverError && typeof rec.driverError.code === 'string') return rec.driverError.code;
  return undefined;
}

/**
 * Orchestrates tenant/branch-scoped absentee report queries, bounded exports, parent notifications, and excused leaves.
 */
@Injectable()
export class ManagerAttendanceAbsenteeReportService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: ManagerAttendanceAbsenteeReportReadRepository,
    private readonly repository: ManagerAttendanceAbsenteeReportRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) throw new ManagerAttendanceAbsenteeReportValidationException(`Valid ${field} UUID is required`);
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new ManagerAttendanceAbsenteeReportDatabaseUnavailableException();
    return this.dataSource;
  }

  private resolveBranchId(requested: string | undefined, actor?: ManagerAbsenteeActorContext): string | undefined {
    const reqBranch = requested?.trim() ? this.assertUuid(requested, 'branchId') : undefined;
    const jwtBranch = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    if (jwtBranch && reqBranch && jwtBranch !== reqBranch) {
      throw new ManagerAttendanceAbsenteeReportForbiddenException('Requested branchId is outside JWT branch scope.');
    }
    return jwtBranch ?? reqBranch;
  }

  private mapError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractPgCode(err);
    if (code === '23505') throw new ManagerAttendanceAbsenteeReportConflictException('Duplicate absentee attendance record conflict.');
    if (code === '22P02' || code === '22001' || code === '23503') {
      throw new ManagerAttendanceAbsenteeReportValidationException('Invalid input or reference format.');
    }
    throw new ManagerAttendanceAbsenteeReportTransactionFailedException();
  }

  private buildFilters(query: ManagerAbsenteeReportQueryDto, branchId?: string) {
    return {
      branchId,
      minDays: query.minDays,
      shift: query.shift,
      alertStatus: query.alertStatus,
      leaveStatus: query.leaveStatus,
      timeHorizon: query.timeHorizon,
      fromDate: query.fromDate,
      toDate: query.toDate,
      search: query.search,
    };
  }

  async listBranchShifts(libraryId: string | undefined, branchId?: string, actor?: ManagerAbsenteeActorContext): Promise<ApiSuccess<ActiveBranchShiftItem[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(branchId, actor);
    const ds = this.assertDb();
    try { return { success: true, message: MANAGER_ABSENTEE_REPORT_MESSAGES.LISTED, data: await queryActiveBranchShifts(ds.manager, validLibraryId, validBranchId), requestId: randomUUID(), statusCode: HttpStatus.OK }; } catch (err) { this.mapError(err); }
  }

  /**
   * Lists paginated consecutive absentees scoped to verified JWT libraryId and branch scope.
   */
  async listAbsentees(libraryId: string | undefined, query: ManagerAbsenteeReportQueryDto, actor?: ManagerAbsenteeActorContext): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const ds = this.assertDb();
    try {
      const result = await this.readRepository.listAbsentees(ds.manager, validLibraryId, { ...this.buildFilters(query, validBranchId), page: query.page, limit: query.limit });
      return { success: true, message: MANAGER_ABSENTEE_REPORT_MESSAGES.LISTED, data: result.items, meta: buildPaginationMeta(result.total, result.page, result.limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Exports filtered absentee report as bounded, formula-safe RFC 4180 CSV.
   */
  async exportCsv(libraryId: string | undefined, query: ManagerAbsenteeReportQueryDto, actor?: ManagerAbsenteeActorContext): Promise<ApiSuccess<ManagerAbsenteeExportResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const ds = this.assertDb();
    try {
      const rows: ManagerAbsenteeReportRowDomain[] = [];
      let page = 1;
      const baseFilters = this.buildFilters(query, validBranchId);
      while (rows.length < MANAGER_ABSENTEE_REPORT_MAX_EXPORT_ROWS) {
        const batch = await this.readRepository.listAbsentees(ds.manager, validLibraryId, { ...baseFilters, page, limit: MANAGER_ABSENTEE_REPORT_EXPORT_PAGE_SIZE });
        rows.push(...batch.items);
        if (batch.items.length < MANAGER_ABSENTEE_REPORT_EXPORT_PAGE_SIZE || rows.length >= batch.total) break;
        page += 1;
      }
      const bounded = rows.slice(0, MANAGER_ABSENTEE_REPORT_MAX_EXPORT_ROWS);
      const businessDate = await this.readRepository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const header = ['Smart ID', 'Name', 'Shift', 'Days Absent', 'Last Seen', 'Parent Phone', 'Parent Notified'].join(',');
      const lines = bounded.map((r) => [escapeCsvCell(r.smartId), escapeCsvCell(r.name), escapeCsvCell(r.shift), String(r.daysAbsent), escapeCsvCell(r.lastSeen), escapeCsvCell(r.parentPhone ?? ''), String(r.parentNotified)].join(','));
      return { success: true, message: MANAGER_ABSENTEE_REPORT_MESSAGES.EXPORTED, data: { filename: `manager-absentee-report-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: bounded.length }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically notifies up to 100 unnotified absentees inside tenant/branch scope with audit and registered outbox events.
   */
  async sendAlerts(libraryId: string | undefined, query: ManagerAbsenteeReportQueryDto, actor?: ManagerAbsenteeActorContext): Promise<ApiSuccess<{ notifiedCount: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const validBranchId = this.resolveBranchId(query.branchId, actor);
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const notifiedCount = await ds.transaction(async (em) => {
        const businessDate = await this.readRepository.resolveTenantBusinessDate(em, validLibraryId);
        const baseFilters = this.buildFilters(query, validBranchId);
        let count = 0;
        let page = 1;
        while (page <= 20) {
          const list = await this.readRepository.listAbsentees(em, validLibraryId, { ...baseFilters, page, limit: MANAGER_ABSENTEE_REPORT_MAX_BATCH_ALERTS });
          if (list.items.length === 0) break;
          for (const item of list.items) {
            if (item.parentNotified) continue;
            const updated = await this.repository.notifyParent(em, validLibraryId, item.memberId, businessDate, item.branchId);
            const message = `Absentee alert: ${updated.smartId} has been absent for ${updated.daysAbsent} consecutive days.`;
            const logId = randomUUID();
            await recordAbsenteeWhatsappLogTx(em, {
              id: logId,
              libraryId: validLibraryId,
              branchId: updated.branchId,
              memberId: updated.memberId,
              recipientPhone: updated.parentPhone,
              messageContent: message,
            });
            await recordAbsenteeAuditAndOutbox(em, {
              libraryId: validLibraryId, branchId: updated.branchId, actorId: validActorId, actorRole, requestId,
              operation: 'ABSENTEE_PARENT_ALERT_SENT', eventType: MANAGER_ABSENTEE_REPORT_EVENTS.PARENT_NOTIFIED, memberId: updated.memberId,
              oldValue: { parentNotified: false },
              newValue: {
                parentNotified: true,
                daysAbsent: updated.daysAbsent,
                channel: 'WHATSAPP',
                recipientPhone: updated.parentPhone ?? '',
                message,
                logId,
              },
              detail: `Batch absentee parent alert recorded for ${updated.smartId}`,
            });
            count += 1;
          }
          if (list.items.length < MANAGER_ABSENTEE_REPORT_MAX_BATCH_ALERTS || page * MANAGER_ABSENTEE_REPORT_MAX_BATCH_ALERTS >= list.total) break;
          page += 1;
        }
        return count;
      });
      return { success: true, message: MANAGER_ABSENTEE_REPORT_MESSAGES.ALERTS_SENT, data: { notifiedCount }, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically marks a member's parent notified inside tenant/branch scope with audit and outbox event.
   */
  async notifyParent(libraryId: string | undefined, memberId: string, dto?: NotifyAbsenteeParentDto, actor?: ManagerAbsenteeActorContext): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const note = dto?.message?.trim() ? dto.message.trim().slice(0, 120) : null;
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepository.resolveTenantBusinessDate(em, validLibraryId);
        const updated = await this.repository.notifyParent(em, validLibraryId, validMemberId, businessDate, jwtBranchId);
        const message = note ?? `Absentee alert: ${updated.smartId} has been absent for ${updated.daysAbsent} consecutive days.`;
        await recordAbsenteeWhatsappLogTx(em, {
          id: requestId,
          libraryId: validLibraryId,
          branchId: updated.branchId,
          memberId: updated.memberId,
          recipientPhone: updated.parentPhone,
          messageContent: message,
        });
        await recordAbsenteeAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId: updated.branchId, actorId: validActorId, actorRole, requestId,
          operation: 'ABSENTEE_PARENT_NOTIFIED', eventType: MANAGER_ABSENTEE_REPORT_EVENTS.PARENT_NOTIFIED, memberId: updated.memberId,
          oldValue: null,
          newValue: {
            parentNotified: true,
            daysAbsent: updated.daysAbsent,
            hasCustomMessage: Boolean(note),
            channel: 'WHATSAPP',
            recipientPhone: updated.parentPhone ?? '',
            message,
            logId: requestId,
          },
          detail: note ? `Parent notification recorded for ${updated.smartId}: ${note}` : `Parent notification recorded for ${updated.smartId}`,
        });
        return updated;
      });
      return { success: true, message: MANAGER_ABSENTEE_REPORT_MESSAGES.PARENT_NOTIFIED, data, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }

  /**
   * Atomically updates excused leave status inside tenant/branch scope with redacted audit log.
   */
  async setExcusedLeave(libraryId: string | undefined, memberId: string, dto: SetAbsenteeExcusedLeaveDto, actor?: ManagerAbsenteeActorContext): Promise<ApiSuccess<ManagerAbsenteeReportRowDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.assertUuid(actor?.actorId, 'actorId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const jwtBranchId = actor?.branchId?.trim() ? this.assertUuid(actor.branchId, 'branchId') : undefined;
    const actorRole = actor?.actorRole?.trim().toUpperCase() || actor?.roles?.[0]?.toUpperCase() || 'MANAGER';
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepository.resolveTenantBusinessDate(em, validLibraryId);
        const updated = await this.repository.setExcusedLeave(em, validLibraryId, validMemberId, dto, businessDate, jwtBranchId);
        await recordAbsenteeAuditAndOutbox(em, {
          libraryId: validLibraryId, branchId: updated.branchId, actorId: validActorId, actorRole, requestId,
          operation: dto.excused ? 'ABSENTEE_EXCUSED_LEAVE_SET' : 'ABSENTEE_EXCUSED_LEAVE_REVOKED', memberId: updated.memberId,
          oldValue: null, newValue: { excused: updated.excused, leaveDuration: updated.leaveDuration ?? null },
          detail: `Excused leave updated to ${String(updated.excused)} for ${updated.smartId}`,
        });
        return updated;
      });
      return { success: true, message: MANAGER_ABSENTEE_REPORT_MESSAGES.EXCUSED_UPDATED, data, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapError(err);
    }
  }
}
