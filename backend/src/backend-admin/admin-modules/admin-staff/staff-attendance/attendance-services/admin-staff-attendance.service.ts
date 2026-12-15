// RESPONSIBILITY: Service orchestrating staff attendance marking, regularization, roster & leaves.
// FLOW: AdminStaffAttendanceCommandController | AdminStaffAttendanceQueryController -> AdminStaffAttendanceService -> DataSource | AdminStaffAttendanceRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  AdminStaffAttendanceMarkDto,
  AdminStaffAttendanceRegularizeDto,
  AdminStaffLeaveCreateDto,
  AdminStaffLeaveDecisionDto,
  AdminStaffRosterUpsertDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-dto/admin-staff-attendance.dto.js';
import {
  AdminStaffAttendanceListQueryDto,
  AdminStaffLeavesListQueryDto,
  AdminStaffRosterListQueryDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-dto/admin-staff-attendance-extra.dto.js';
import {
  AdminStaffAttendanceDatabaseUnavailableException,
  AdminStaffAttendanceTransactionFailedException,
  AdminStaffAttendanceValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-exceptions/admin-staff-attendance.exceptions.js';
import { AdminStaffAttendanceRepository } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-repositories/admin-staff-attendance.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminStaffAttendanceRecordDomain,
  AdminStaffLeaveRequestDomain,
  AdminStaffRosterSlotDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-domain/admin-staff-attendance.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-staff-attendance.service implementation.
 */
@Injectable()
export class AdminStaffAttendanceService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminStaffAttendanceRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminStaffAttendanceValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminStaffAttendanceDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  private parsePage(query?: { page?: number; limit?: number }): Readonly<{ page: number; limit: number; offset: number }> {
    try {
      return parseNumberedPage({
        ...(query?.page !== undefined ? { page: query.page } : {}),
        ...(query?.limit !== undefined ? { limit: query.limit } : {}),
      });
    } catch {
      throw new AdminStaffAttendanceValidationException('Invalid pagination parameters');
    }
  }

  async listAttendance(
    libraryId?: string,
    branchId?: string,
    staffId?: string,
    attendanceDate?: string,
    status?: string,
    query?: AdminStaffAttendanceListQueryDto,
  ): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validStaffId = staffId?.trim() ? this.assertUuid(staffId, 'staffId') : undefined;
    const { page, limit, offset } = this.parsePage(query);
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listAttendance(
        ds.manager,
        validLibraryId,
        validBranchId,
        validStaffId,
        attendanceDate?.trim().slice(0, 10) || undefined,
        status?.trim() || undefined,
        limit,
        offset,
      );
      return {
        success: true,
        message: 'ADMIN.STAFF_ATTENDANCE_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffAttendanceTransactionFailedException();
    }
  }

  private normalizeOptionalUuid(val?: string): string | undefined {
    const t = val?.trim().toLowerCase();
    return t && UUID_RE.test(t) ? t : undefined;
  }

  /**
   * @description Executes markAttendance operation.
   * @returns Promise resolving to the operation result.
   */
  async markAttendance(
    libraryId: string | undefined,
    rawInput: unknown,
    actorId?: string,
  ): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.normalizeOptionalUuid(actorId);
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminStaffAttendanceValidationException('Invalid attendance payload');
    }
    const dto = plainToInstance(AdminStaffAttendanceMarkDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminStaffAttendanceValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      const record = await ds.transaction((manager) =>
        this.repository.upsertAttendance(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          staffId: dto.staffId.toLowerCase(),
          attendanceDate: dto.attendanceDate.slice(0, 10),
          status: dto.status,
          shiftName: dto.shiftName?.trim() ?? null,
          shiftType: dto.shiftType?.trim() ?? null,
          shiftTiming: dto.shiftTiming?.trim() ?? null,
          totalHours: dto.totalHours?.trim() ?? '0',
          checkInAt: dto.checkInAt ?? null,
          checkOutAt: dto.checkOutAt ?? null,
          regularizationNote: null,
          ...(validActorId ? { actorId: validActorId } : {}),
        }),
      );
      return { success: true, message: 'ADMIN.STAFF_ATTENDANCE_RECORDED', data: record, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffAttendanceTransactionFailedException();
    }
  }

  /**
   * @description Executes regularizeAttendance operation.
   * @returns Promise resolving to the operation result.
   */
  async regularizeAttendance(
    libraryId: string | undefined,
    rawInput: unknown,
    actorId?: string,
  ): Promise<ApiSuccess<AdminStaffAttendanceRecordDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.normalizeOptionalUuid(actorId);
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminStaffAttendanceValidationException('Invalid regularization payload');
    }
    const dto = plainToInstance(AdminStaffAttendanceRegularizeDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminStaffAttendanceValidationException('Validation failed');
    if (!dto.regularizationNote.trim()) {
      throw new AdminStaffAttendanceValidationException('regularizationNote cannot be blank');
    }

    const ds = this.assertDb();
    try {
      const record = await ds.transaction((manager) =>
        this.repository.upsertAttendance(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          staffId: dto.staffId.toLowerCase(),
          attendanceDate: dto.attendanceDate.slice(0, 10),
          status: dto.status,
          shiftName: null,
          shiftType: null,
          shiftTiming: null,
          totalHours: dto.totalHours?.trim() ?? '8.00',
          checkInAt: dto.checkInAt ?? null,
          checkOutAt: dto.checkOutAt ?? null,
          regularizationNote: dto.regularizationNote.trim(),
          ...(validActorId ? { actorId: validActorId } : {}),
        }),
      );
      return { success: true, message: 'ADMIN.STAFF_ATTENDANCE_REGULARIZED', data: record, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffAttendanceTransactionFailedException();
    }
  }

  /**
   * @description Executes listRoster operation with bounded pagination.
   * @returns Promise resolving to the paginated roster slots.
   */
  async listRoster(
    libraryId?: string,
    branchId?: string,
    query?: AdminStaffRosterListQueryDto,
  ): Promise<ApiSuccess<AdminStaffRosterSlotDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page, limit, offset } = this.parsePage(query);
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listRoster(ds.manager, validLibraryId, validBranchId, limit, offset);
      return {
        success: true,
        message: 'ADMIN.STAFF_ROSTER_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffAttendanceTransactionFailedException();
    }
  }

  /**
   * @description Executes createRosterSlot operation.
   * @returns Promise resolving to the operation result.
   */
  async createRosterSlot(
    libraryId: string | undefined,
    rawInput: unknown,
    actorId?: string,
  ): Promise<ApiSuccess<AdminStaffRosterSlotDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.normalizeOptionalUuid(actorId);
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminStaffAttendanceValidationException('Invalid roster payload');
    }
    const dto = plainToInstance(AdminStaffRosterUpsertDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminStaffAttendanceValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      const slot = await ds.transaction((manager) =>
        this.repository.createRosterSlot(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          staffId: dto.staffId.toLowerCase(),
          shiftType: dto.shiftType.trim(),
          timing: dto.timing.trim(),
          daysActive: dto.daysActive.map((d) => d.trim()).filter(Boolean),
          ...(validActorId ? { actorId: validActorId } : {}),
        }),
      );
      return { success: true, message: 'ADMIN.STAFF_ROSTER_CREATED', data: slot, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffAttendanceTransactionFailedException();
    }
  }

  /**
   * @description Executes listLeaves operation with bounded pagination.
   * @returns Promise resolving to the paginated leave requests.
   */
  async listLeaves(
    libraryId?: string,
    branchId?: string,
    status?: string,
    query?: AdminStaffLeavesListQueryDto,
  ): Promise<ApiSuccess<AdminStaffLeaveRequestDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page, limit, offset } = this.parsePage(query);
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listLeaves(
        ds.manager,
        validLibraryId,
        validBranchId,
        status?.trim() || undefined,
        limit,
        offset,
      );
      return {
        success: true,
        message: 'ADMIN.STAFF_LEAVES_LISTED',
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffAttendanceTransactionFailedException();
    }
  }

  /**
   * @description Executes createLeaveRequest operation.
   * @returns Promise resolving to the operation result.
   */
  async createLeaveRequest(
    libraryId: string | undefined,
    rawInput: unknown,
    actorId?: string,
  ): Promise<ApiSuccess<AdminStaffLeaveRequestDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validActorId = this.normalizeOptionalUuid(actorId);
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminStaffAttendanceValidationException('Invalid leave request payload');
    }
    const dto = plainToInstance(AdminStaffLeaveCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminStaffAttendanceValidationException('Validation failed');
    if (!dto.reason.trim()) throw new AdminStaffAttendanceValidationException('reason cannot be blank');
    if (dto.fromDate.slice(0, 10) > dto.toDate.slice(0, 10)) {
      throw new AdminStaffAttendanceValidationException('fromDate cannot be after toDate');
    }

    const ds = this.assertDb();
    try {
      const created = await ds.transaction((manager) =>
        this.repository.createLeaveRequest(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          staffId: dto.staffId.toLowerCase(),
          fromDate: dto.fromDate.slice(0, 10),
          toDate: dto.toDate.slice(0, 10),
          leaveType: dto.leaveType,
          daysCount: dto.daysCount,
          reason: dto.reason.trim(),
          ...(validActorId ? { actorId: validActorId } : {}),
        }),
      );
      return { success: true, message: 'ADMIN.STAFF_LEAVE_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffAttendanceTransactionFailedException();
    }
  }

  async decideLeaveRequest(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    branchId?: string,
    actorId?: string,
  ): Promise<ApiSuccess<AdminStaffLeaveRequestDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validActorId = this.normalizeOptionalUuid(actorId);
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminStaffAttendanceValidationException('Invalid leave decision payload');
    }
    const dto = plainToInstance(AdminStaffLeaveDecisionDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminStaffAttendanceValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      const decided = await ds.transaction((manager) =>
        this.repository.decideLeaveRequest(manager, validLibraryId, validId, dto.status, validBranchId, validActorId),
      );
      return { success: true, message: 'ADMIN.STAFF_LEAVE_DECIDED', data: decided, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminStaffAttendanceTransactionFailedException();
    }
  }
}
