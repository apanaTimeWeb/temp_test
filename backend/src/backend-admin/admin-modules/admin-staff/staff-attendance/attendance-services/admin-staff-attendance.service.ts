// RESPONSIBILITY: Service orchestrating staff attendance marking, regularization, roster & leaves with actor, locking, audit & outbox.
// FLOW: controllers -> AdminStaffAttendanceService -> read/write repositories -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  ADMIN_STAFF_ATTENDANCE_EVENTS,
  ADMIN_STAFF_ATTENDANCE_MESSAGES,
  ADMIN_STAFF_ATTENDANCE_UUID_RE,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-constants/admin-staff-attendance.constants.js';
import {
  AdminStaffAttendanceMarkDto,
  AdminStaffAttendanceRegularizeDto,
  AdminStaffRosterUpsertDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-dto/admin-staff-attendance.dto.js';
import {
  AdminStaffAttendanceListQueryDto,
  AdminStaffLeaveCreateDto,
  AdminStaffLeaveDecisionDto,
  AdminStaffLeavesListQueryDto,
  AdminStaffRosterListQueryDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-dto/admin-staff-attendance-extra.dto.js';
import {
  AdminStaffAttendanceConflictException,
  AdminStaffAttendanceDatabaseUnavailableException,
  AdminStaffAttendanceNotFoundException,
  AdminStaffAttendanceTransactionFailedException,
  AdminStaffAttendanceUnauthorizedException,
  AdminStaffAttendanceValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-exceptions/admin-staff-attendance.exceptions.js';
import {
  extractAttendancePgErrorCode,
  isValidAttendanceCalendarDate,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-mappers/admin-staff-attendance.mapper.js';
import { queryAttendanceShiftOptions, queryAttendanceStaffOptions } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-options.repository.js';
import { AdminStaffAttendanceReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-read.repository.js';
import { AdminStaffAttendanceWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance-write.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminStaffAttendanceRecordDomain, AdminStaffAttendanceShiftOptionDomain, AdminStaffAttendanceStaffOptionDomain, AdminStaffLeaveRequestDomain, AdminStaffRosterSlotDomain } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';
import type {
  AdminStaffAttendanceActor,
  AttendanceMutationRecordParams,
  VerifiedStaffAttendanceActor,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-types/admin-staff-attendance.types.js';

@Injectable()
export class AdminStaffAttendanceService {
  private readonly logger = new Logger(AdminStaffAttendanceService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminStaffAttendanceReadRepository,
    private readonly writeRepository: AdminStaffAttendanceWriteRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_STAFF_ATTENDANCE_UUID_RE.test(t)) throw new AdminStaffAttendanceValidationException(`Valid ${field} UUID is required`, { [field]: [`Valid ${field} UUID is required`] });
    return t;
  }

  private assertActor(actor?: AdminStaffAttendanceActor): VerifiedStaffAttendanceActor {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_STAFF_ATTENDANCE_UUID_RE.test(actorId)) throw new AdminStaffAttendanceUnauthorizedException();
    return { actorId, actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }

  private assertDb(): DataSource { if (!this.dataSource?.isInitialized) throw new AdminStaffAttendanceDatabaseUnavailableException(); return this.dataSource; }
  private assertCalendarDate(raw: string, field: string): string {
    const dateOnly = raw.trim().slice(0, 10);
    if (!isValidAttendanceCalendarDate(dateOnly)) throw new AdminStaffAttendanceValidationException(`Invalid calendar date for ${field}`, { [field]: ['Must be a valid YYYY-MM-DD calendar date'] });
    return dateOnly;
  }
  private assertTimeAndHours(totalHours: string | undefined, checkInAt?: string, checkOutAt?: string): void {
    if (totalHours !== undefined && Number(totalHours) > 24) throw new AdminStaffAttendanceValidationException('totalHours cannot exceed 24', { totalHours: ['totalHours must be <= 24'] });
    if (checkInAt && checkOutAt && Date.parse(checkOutAt) < Date.parse(checkInAt)) throw new AdminStaffAttendanceValidationException('checkOutAt cannot be before checkInAt', { checkOutAt: ['checkOutAt must be >= checkInAt'] });
  }
  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractAttendancePgErrorCode(err);
    if (code === '23505') throw new AdminStaffAttendanceConflictException('Duplicate staff attendance record');
    if (code === '22P02' || code === '22003' || code === '22007' || code === '22008' || code === '23503' || code === '23514') throw new AdminStaffAttendanceValidationException('Invalid database input or constraint violation');
    this.logger.error(`STAFF_ATTENDANCE_DB_ERROR code=${code || 'NONE'} name=${err instanceof Error ? err.name : 'UnknownError'}`);
    throw new AdminStaffAttendanceTransactionFailedException();
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown, fallback: string): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminStaffAttendanceValidationException(fallback);
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length === 0) return dto;
    const validationErrors: Record<string, string[]> = {};
    for (const err of errors) validationErrors[err.property] = Object.values(err.constraints ?? {});
    throw new AdminStaffAttendanceValidationException('Validation failed', validationErrors);
  }

  private parsePage(query?: { page?: number; limit?: number }) {
    try {
      return parseNumberedPage({ ...(query?.page !== undefined ? { page: query.page } : {}), ...(query?.limit !== undefined ? { limit: query.limit } : {}) });
    } catch {
      throw new AdminStaffAttendanceValidationException('Invalid pagination parameters');
    }
  }

  private async runTx<T>(fn: (manager: EntityManager) => Promise<T>): Promise<T> {
    try { return await this.assertDb().transaction(fn); } catch (err) { this.mapPgError(err); }
  }

  private async ensureStaff(manager: EntityManager, libraryId: string, branchId: string, staffId: string): Promise<void> {
    if (!(await this.readRepository.staffBelongsToBranch(manager, libraryId, branchId, staffId))) {
      throw new AdminStaffAttendanceValidationException('Referenced staffId does not belong to branchId/libraryId');
    }
  }

  private async recordMutation(manager: EntityManager, p: AttendanceMutationRecordParams): Promise<void> {
    await this.writeRepository.writeAuditLog(manager, {
      libraryId: p.libraryId, actorId: p.actor.actorId, actorRole: p.actor.actorRole, operation: p.eventType,
      resourceType: p.resourceType, resourceId: p.resourceId, requestId: p.requestId,
      reason: p.reason, oldValue: p.oldValue ?? null, newValue: p.newValue ?? null,
    });
    await this.writeRepository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }

  /** Lists paginated staff attendance logs. */
  async listAttendance(libraryId?: string, branchId?: string, staffId?: string, attendanceDate?: string, status?: string, query?: AdminStaffAttendanceListQueryDto): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validStaffId = staffId?.trim() ? this.assertUuid(staffId, 'staffId') : undefined;
    const validDate = attendanceDate?.trim() ? this.assertCalendarDate(attendanceDate, 'attendanceDate') : undefined;
    const { page, limit, offset } = this.parsePage(query);
    try {
      const { items, total, activeStaffCount } = await this.readRepository.listAttendance(this.assertDb().manager, validLibraryId, validBranchId, validStaffId, validDate, status?.trim() || undefined, limit, offset);
      return { success: true, message: ADMIN_STAFF_ATTENDANCE_MESSAGES.ATTENDANCE_LISTED, data: items, meta: { ...buildPaginationMeta(total, page, limit), ...(typeof activeStaffCount === 'number' ? { activeStaffCount } : {}) }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  private async saveAttendanceEntry(
    libraryId: string | undefined,
    actor: AdminStaffAttendanceActor | undefined,
    dto: { branchId: string; staffId: string; attendanceDate: string; status: AdminStaffAttendanceRecordDomain['status']; shiftName?: string; shiftType?: string; shiftTiming?: string; totalHours?: string; checkInAt?: string; checkOutAt?: string },
    opts: { regularizeNote: string | null; defaultHours: string; eventType: string; message: string; statusCode: HttpStatus },
  ): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const attendanceDate = this.assertCalendarDate(dto.attendanceDate, 'attendanceDate');
    const maxAllowedDate = new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);
    if (attendanceDate > maxAllowedDate) {
      throw new AdminStaffAttendanceValidationException('attendanceDate cannot be in the future');
    }
    this.assertTimeAndHours(dto.totalHours, dto.checkInAt, dto.checkOutAt);
    const requestId = randomUUID();
    return this.runTx(async (manager) => {
      const [branchId, staffId] = [dto.branchId.toLowerCase(), dto.staffId.toLowerCase()];
      await this.ensureStaff(manager, validLibraryId, branchId, staffId);
      const prev = typeof this.readRepository.findAttendanceSnapshot === 'function' ? await this.readRepository.findAttendanceSnapshot(manager, validLibraryId, staffId, attendanceDate) : null;
      const record = await this.writeRepository.upsertAttendance(manager, {
        libraryId: validLibraryId, branchId, staffId, attendanceDate, status: dto.status,
        shiftName: opts.regularizeNote ? null : (dto.shiftName?.trim() ?? null),
        shiftType: opts.regularizeNote ? null : (dto.shiftType?.trim() ?? null),
        shiftTiming: opts.regularizeNote ? null : (dto.shiftTiming?.trim() ?? null),
        totalHours: dto.totalHours?.trim() ?? opts.defaultHours, checkInAt: dto.checkInAt ?? null, checkOutAt: dto.checkOutAt ?? null, regularizationNote: opts.regularizeNote,
      });
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: opts.eventType, resourceType: 'STAFF_ATTENDANCE',
        resourceId: record.id, requestId, reason: opts.regularizeNote ?? `Status ${dto.status} on ${attendanceDate}`,
        oldValue: prev?.status ? { status: prev.status, totalHours: prev.total_hours ?? null, branchId: prev.branch_id ?? null } : null,
        newValue: { status: record.status, attendanceDate, totalHours: record.totalHours, ...(opts.regularizeNote ? { regularizationNote: record.regularizationNote } : {}) },
        payload: { libraryId: validLibraryId, branchId, staffId, recordId: record.id, status: record.status, attendanceDate, actorId: verifiedActor.actorId, requestId },
      });
      return { success: true, message: opts.message, data: record, requestId, statusCode: opts.statusCode };
    });
  }

  /** Marks or updates daily staff attendance atomically with audit log and outbox event. */
  async markAttendance(libraryId: string | undefined, rawInput: unknown, actor?: AdminStaffAttendanceActor): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain>> {
    this.assertActor(actor);
    const dto = this.validateDto(AdminStaffAttendanceMarkDto, rawInput, 'Invalid attendance payload');
    return this.saveAttendanceEntry(libraryId, actor, dto, { regularizeNote: null, defaultHours: '0', eventType: ADMIN_STAFF_ATTENDANCE_EVENTS.MARKED, message: ADMIN_STAFF_ATTENDANCE_MESSAGES.ATTENDANCE_RECORDED, statusCode: HttpStatus.CREATED });
  }

  /** Regularizes a daily staff attendance entry atomically with audit log and outbox event. */
  async regularizeAttendance(libraryId: string | undefined, rawInput: unknown, actor?: AdminStaffAttendanceActor): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain>> {
    this.assertActor(actor);
    const dto = this.validateDto(AdminStaffAttendanceRegularizeDto, rawInput, 'Invalid regularization payload');
    if (!dto.regularizationNote.trim()) throw new AdminStaffAttendanceValidationException('regularizationNote cannot be blank');
    return this.saveAttendanceEntry(libraryId, actor, dto, { regularizeNote: dto.regularizationNote.trim(), defaultHours: '8.00', eventType: ADMIN_STAFF_ATTENDANCE_EVENTS.REGULARIZED, message: ADMIN_STAFF_ATTENDANCE_MESSAGES.ATTENDANCE_REGULARIZED, statusCode: HttpStatus.OK });
  }

  /** Lists paginated weekly shift roster slots. */
  async listRoster(libraryId?: string, branchId?: string, query?: AdminStaffRosterListQueryDto): Promise<ApiSuccess<AdminStaffRosterSlotDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page, limit, offset } = this.parsePage(query);
    try {
      const { items, total } = await this.readRepository.listRoster(this.assertDb().manager, validLibraryId, validBranchId, limit, offset);
      return { success: true, message: ADMIN_STAFF_ATTENDANCE_MESSAGES.ROSTER_LISTED, data: items, meta: buildPaginationMeta(total, page, limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  /** Creates a weekly shift roster slot atomically with audit log and outbox event. */
  async createRosterSlot(libraryId: string | undefined, rawInput: unknown, actor?: AdminStaffAttendanceActor): Promise<ApiSuccess<AdminStaffRosterSlotDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const dto = this.validateDto(AdminStaffRosterUpsertDto, rawInput, 'Invalid roster payload');
    const daysActive = dto.daysActive.map((d) => d.trim()).filter(Boolean);
    if (!dto.shiftType.trim() || !dto.timing.trim() || daysActive.length === 0) {
      throw new AdminStaffAttendanceValidationException('shiftType, timing, and daysActive must not be blank');
    }
    const requestId = randomUUID();
    return this.runTx(async (manager) => {
      const [branchId, staffId] = [dto.branchId.toLowerCase(), dto.staffId.toLowerCase()];
      await this.ensureStaff(manager, validLibraryId, branchId, staffId);
      const slot = await this.writeRepository.createRosterSlot(manager, { libraryId: validLibraryId, branchId, staffId, shiftType: dto.shiftType.trim(), timing: dto.timing.trim(), daysActive });
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_ATTENDANCE_EVENTS.ROSTER_SAVED, resourceType: 'STAFF_ROSTER_SLOT',
        resourceId: slot.id, requestId, reason: `${slot.shiftType} (${slot.timing})`,
        newValue: { shiftType: slot.shiftType, timing: slot.timing, daysActive: slot.daysActive },
        payload: { libraryId: validLibraryId, branchId, staffId, rosterSlotId: slot.id, actorId: verifiedActor.actorId, requestId },
      });
      return { success: true, message: ADMIN_STAFF_ATTENDANCE_MESSAGES.ROSTER_CREATED, data: slot, requestId, statusCode: HttpStatus.CREATED };
    });
  }

  /** Lists paginated staff leave requests. */
  async listLeaves(libraryId?: string, branchId?: string, status?: string, query?: AdminStaffLeavesListQueryDto): Promise<ApiSuccess<AdminStaffLeaveRequestDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page, limit, offset } = this.parsePage(query);
    try {
      const { items, total } = await this.readRepository.listLeaves(this.assertDb().manager, validLibraryId, validBranchId, status?.trim() || undefined, limit, offset);
      return { success: true, message: ADMIN_STAFF_ATTENDANCE_MESSAGES.LEAVES_LISTED, data: items, meta: buildPaginationMeta(total, page, limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  /** Creates a staff leave request atomically with audit log and outbox event. */
  async createLeaveRequest(libraryId: string | undefined, rawInput: unknown, actor?: AdminStaffAttendanceActor): Promise<ApiSuccess<AdminStaffLeaveRequestDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const dto = this.validateDto(AdminStaffLeaveCreateDto, rawInput, 'Invalid leave request payload');
    if (!dto.reason.trim()) throw new AdminStaffAttendanceValidationException('reason cannot be blank');
    const [fromDate, toDate] = [this.assertCalendarDate(dto.fromDate, 'fromDate'), this.assertCalendarDate(dto.toDate, 'toDate')];
    if (fromDate > toDate) throw new AdminStaffAttendanceValidationException('fromDate cannot be after toDate');
    const requestId = randomUUID();
    return this.runTx(async (manager) => {
      const [branchId, staffId] = [dto.branchId.toLowerCase(), dto.staffId.toLowerCase()];
      await this.ensureStaff(manager, validLibraryId, branchId, staffId);
      const created = await this.writeRepository.createLeaveRequest(manager, { libraryId: validLibraryId, branchId, staffId, fromDate, toDate, leaveType: dto.leaveType, daysCount: dto.daysCount, reason: dto.reason.trim() });
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_ATTENDANCE_EVENTS.LEAVE_REQUESTED, resourceType: 'STAFF_LEAVE_REQUEST',
        resourceId: created.id, requestId, reason: `${dto.leaveType} (${fromDate}..${toDate})`,
        newValue: { leaveType: created.leaveType, fromDate, toDate, daysCount: created.daysCount, status: created.status },
        payload: { libraryId: validLibraryId, branchId, staffId, leaveId: created.id, actorId: verifiedActor.actorId, requestId },
      });
      return { success: true, message: ADMIN_STAFF_ATTENDANCE_MESSAGES.LEAVE_CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
    });
  }

  /** Decides a PENDING leave request under FOR UPDATE lock with audit log and outbox event. */
  async decideLeaveRequest(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminStaffAttendanceActor): Promise<ApiSuccess<AdminStaffLeaveRequestDomain>> {
    const verifiedActor = this.assertActor(actor);
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const dto = this.validateDto(AdminStaffLeaveDecisionDto, rawInput, 'Invalid leave decision payload');
    const requestId = randomUUID();
    return this.runTx(async (manager) => {
      const existing = await this.readRepository.findLeaveForUpdate(manager, validLibraryId, validId, validBranchId);
      if (!existing) throw new AdminStaffAttendanceNotFoundException();
      if (existing.status !== 'PENDING') throw new AdminStaffAttendanceConflictException(`Leave request is already ${existing.status}`);
      const decided = await this.writeRepository.updateLeaveDecision(manager, validLibraryId, validId, dto.status, validBranchId);
      if (!decided) throw new AdminStaffAttendanceConflictException();
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_ATTENDANCE_EVENTS.LEAVE_DECIDED, resourceType: 'STAFF_LEAVE_REQUEST',
        resourceId: decided.id, requestId, reason: `Leave ${decided.id} marked ${dto.status}`,
        oldValue: { status: existing.status }, newValue: { status: decided.status },
        payload: { libraryId: validLibraryId, branchId: decided.branchId, leaveId: decided.id, status: decided.status, actorId: verifiedActor.actorId, requestId },
      });
      return { success: true, message: ADMIN_STAFF_ATTENDANCE_MESSAGES.LEAVE_DECIDED, data: decided, requestId, statusCode: HttpStatus.OK };
    });
  }

  private async listOptions<T>(libraryId: string | undefined, branchId: string | undefined, message: string, fetcher: (m: EntityManager, l: string, b?: string) => Promise<T[]>): Promise<ApiSuccess<T[]>> {
    const [validLibraryId, validBranchId] = [this.assertUuid(libraryId, 'libraryId'), branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined];
    try { return { success: true, message, data: await fetcher(this.assertDb().manager, validLibraryId, validBranchId), requestId: randomUUID(), statusCode: HttpStatus.OK }; } catch (err) { this.mapPgError(err); }
  }
  listStaffOptions(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminStaffAttendanceStaffOptionDomain[]>> { return this.listOptions(libraryId, branchId, ADMIN_STAFF_ATTENDANCE_MESSAGES.STAFF_OPTIONS_LISTED, queryAttendanceStaffOptions); }
  listShiftOptions(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminStaffAttendanceShiftOptionDomain[]>> { return this.listOptions(libraryId, branchId, ADMIN_STAFF_ATTENDANCE_MESSAGES.SHIFT_OPTIONS_LISTED, queryAttendanceShiftOptions); }
}
