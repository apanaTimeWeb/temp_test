// RESPONSIBILITY: Branch-scoped business service for manager staff attendance (S23 #1b).
// FLOW: Controllers -> ManagerAttendanceStaffService -> ManagerAttendanceStaffRepository

import { randomUUID } from 'node:crypto';
import { BadRequestException, ForbiddenException, HttpStatus, Injectable, NotFoundException, Optional, ServiceUnavailableException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { ManagerAttendanceStaffRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff.repository.js';
import type {
  ManagerStaffAttendanceActor,
  ManagerStaffAttendanceRecord,
  ManagerStaffLeaveRecord,
  ManagerStaffRosterItem,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-constants/manager-attendance-staff.constants.js';
import type {
  ManagerStaffLeaveCreateDto,
  ManagerStaffPunchDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-dto/manager-attendance-staff.dto.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { DataSource, EntityManager } from 'typeorm';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function todayLocalIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

@Injectable()
export class ManagerAttendanceStaffService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAttendanceStaffRepository,
  ) {}

  private assertScope(libraryId?: string, actor?: ManagerStaffAttendanceActor): { libraryId: string; branchId: string; actorId: string | null; actorRole: string } {
    const lib = libraryId?.trim().toLowerCase();
    const br = actor?.branchId?.trim().toLowerCase();
    if (!lib || !UUID_RE.test(lib)) throw new BadRequestException('Valid libraryId is required');
    if (!br || !UUID_RE.test(br)) throw new ForbiddenException('Branch scope is required for manager staff attendance');
    const actorId = actor?.actorId?.trim().toLowerCase();
    return { libraryId: lib, branchId: br, actorId: actorId && UUID_RE.test(actorId) ? actorId : null, actorRole: actor?.actorRole ?? 'MANAGER' };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ServiceUnavailableException('Database unavailable');
    }
    return this.dataSource;
  }

  async listRoster(libraryId?: string, actor?: ManagerStaffAttendanceActor): Promise<ApiSuccess<ManagerStaffRosterItem[]>> {
    const scope = this.assertScope(libraryId, actor);
    const items = await this.repository.listActiveRoster(this.assertDb().manager, scope.libraryId, scope.branchId);
    return { success: true, message: 'Staff roster retrieved', data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
  }

  async listAttendance(libraryId: string | undefined, date: string | undefined, actor?: ManagerStaffAttendanceActor): Promise<ApiSuccess<ManagerStaffAttendanceRecord[]>> {
    const scope = this.assertScope(libraryId, actor);
    const targetDate = date?.trim() || todayLocalIso();
    const items = await this.repository.listAttendanceByDate(this.assertDb().manager, scope.libraryId, scope.branchId, targetDate);
    return { success: true, message: 'Staff attendance retrieved', data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
  }

  async listLeaves(libraryId?: string, actor?: ManagerStaffAttendanceActor): Promise<ApiSuccess<ManagerStaffLeaveRecord[]>> {
    const scope = this.assertScope(libraryId, actor);
    const items = await this.repository.listLeaves(this.assertDb().manager, scope.libraryId, scope.branchId);
    return { success: true, message: 'Staff leave requests retrieved', data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
  }

  async punchOrMark(libraryId: string | undefined, dto: ManagerStaffPunchDto, actor?: ManagerStaffAttendanceActor): Promise<ApiSuccess<ManagerStaffAttendanceRecord>> {
    const scope = this.assertScope(libraryId, actor);
    const requestId = randomUUID();
    const ds = this.assertDb();
    const run = async (manager: EntityManager): Promise<ManagerStaffAttendanceRecord> => {
      const exists = await this.repository.staffBelongsToBranch(manager, scope.libraryId, scope.branchId, dto.staffId.toLowerCase());
      if (!exists) throw new NotFoundException('Active staff member not found in your branch');
      return this.repository.upsertPunch(manager, {
        libraryId: scope.libraryId, branchId: scope.branchId, staffId: dto.staffId.toLowerCase(),
        attendanceDate: dto.attendanceDate, action: dto.action, status: dto.status ?? 'PRESENT',
        shiftName: dto.shiftName?.trim() || null, note: dto.note?.trim() || null,
        actorId: scope.actorId, actorRole: scope.actorRole, requestId,
      });
    };
    const record = typeof ds.transaction === 'function' ? await ds.transaction(run) : await run(ds.manager);
    return { success: true, message: 'Staff attendance updated', data: record, requestId, statusCode: HttpStatus.OK };
  }

  async createLeaveRequest(libraryId: string | undefined, dto: ManagerStaffLeaveCreateDto, actor?: ManagerStaffAttendanceActor): Promise<ApiSuccess<ManagerStaffLeaveRecord>> {
    const scope = this.assertScope(libraryId, actor);
    if (dto.fromDate > dto.toDate) throw new BadRequestException('fromDate must be on or before toDate');
    const requestId = randomUUID();
    const ds = this.assertDb();
    const run = async (manager: EntityManager): Promise<ManagerStaffLeaveRecord> => {
      const exists = await this.repository.staffBelongsToBranch(manager, scope.libraryId, scope.branchId, dto.staffId.toLowerCase());
      if (!exists) throw new NotFoundException('Active staff member not found in your branch');
      return this.repository.createLeaveRequest(manager, {
        libraryId: scope.libraryId, branchId: scope.branchId, staffId: dto.staffId.toLowerCase(),
        fromDate: dto.fromDate, toDate: dto.toDate, leaveType: dto.leaveType,
        daysCount: dto.daysCount, reason: dto.reason.trim(),
        actorId: scope.actorId, actorRole: scope.actorRole, requestId,
      });
    };
    const record = typeof ds.transaction === 'function' ? await ds.transaction(run) : await run(ds.manager);
    return { success: true, message: 'Leave request submitted', data: record, requestId, statusCode: HttpStatus.CREATED };
  }
}
