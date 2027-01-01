// RESPONSIBILITY: Branch-scoped business service for manager staff attendance (pagination, org-ADMIN branch selector, server leave days & overlap guard).
// FLOW: Controllers -> ManagerAttendanceStaffService -> ManagerAttendanceStaffRepository

import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_ATTENDANCE_STAFF_MAX_LIMIT,
  MANAGER_ATTENDANCE_STAFF_ORG_ROLES,
  type ManagerStaffAttendanceActor,
  type ManagerStaffAttendanceRecord,
  type ManagerStaffLeaveRecord,
  type ManagerStaffRosterItem,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-constants/manager-attendance-staff.constants.js';
import {
  assertNoOverlappingLeaveTx,
  computeInclusiveLeaveDays,
  resolveTenantBusinessDate,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff-write.helper.js';
import { ManagerAttendanceStaffRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff.repository.js';
import type {
  ManagerStaffAttendanceQueryDto,
  ManagerStaffLeaveCreateDto,
  ManagerStaffListQueryDto,
  ManagerStaffPunchDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-dto/manager-attendance-staff.dto.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';
import type { DataSource, EntityManager } from 'typeorm';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizePageLimit(query?: ManagerStaffListQueryDto): { page: number; limit: number } {
  const page = query?.page && Number.isInteger(query.page) && query.page >= 1 ? query.page : 1;
  const rawLimit = query?.limit && Number.isInteger(query.limit) && query.limit >= 1 ? query.limit : MANAGER_ATTENDANCE_STAFF_MAX_LIMIT;
  return { page, limit: Math.min(rawLimit, MANAGER_ATTENDANCE_STAFF_MAX_LIMIT) };
}

function isOrgAdmin(actor?: ManagerStaffAttendanceActor): boolean {
  const allRoles = [
    ...(actor?.roles ?? []),
    ...(actor?.actorRole ? [actor.actorRole] : []),
  ];
  return allRoles.some((r) => MANAGER_ATTENDANCE_STAFF_ORG_ROLES.has(String(r).trim().toUpperCase()));
}

@Injectable()
export class ManagerAttendanceStaffService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAttendanceStaffRepository,
  ) {}

  private async resolveScope(
    manager: EntityManager,
    libraryId?: string,
    actor?: ManagerStaffAttendanceActor,
    requestedBranchId?: string,
  ): Promise<{ libraryId: string; branchId: string; actorId: string | null; actorRole: string }> {
    const lib = libraryId?.trim().toLowerCase();
    if (!lib || !UUID_RE.test(lib)) throw new BadRequestException('Valid libraryId is required');
    const jwtBranch = actor?.branchId?.trim().toLowerCase();
    const reqBranch = requestedBranchId?.trim().toLowerCase();

    let resolvedBranch: string | undefined;
    if (jwtBranch && UUID_RE.test(jwtBranch)) {
      if (reqBranch && reqBranch !== jwtBranch) {
        throw new ForbiddenException('Cross-branch access denied');
      }
      resolvedBranch = jwtBranch;
    } else if (reqBranch && UUID_RE.test(reqBranch)) {
      if (isOrgAdmin(actor)) {
        resolvedBranch = reqBranch;
      } else {
        const belongs = typeof this.repository.branchBelongsToLibrary === 'function'
          ? await this.repository.branchBelongsToLibrary(manager, lib, reqBranch)
          : false;
        if (!belongs) {
          throw new ForbiddenException('Cross-branch access denied');
        }
        resolvedBranch = reqBranch;
      }
    } else if (typeof this.repository.resolveDefaultBranchId === 'function') {
      const fallback = await this.repository.resolveDefaultBranchId(manager, lib);
      if (fallback && UUID_RE.test(fallback)) {
        resolvedBranch = fallback.toLowerCase();
      }
    }

    if (!resolvedBranch) {
      throw new ForbiddenException('Branch scope is required for manager staff attendance');
    }
    const actorId = actor?.actorId?.trim().toLowerCase();
    return {
      libraryId: lib,
      branchId: resolvedBranch,
      actorId: actorId && UUID_RE.test(actorId) ? actorId : null,
      actorRole: actor?.actorRole ?? 'MANAGER',
    };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ServiceUnavailableException('Database unavailable');
    }
    return this.dataSource;
  }

  private async runStaffOp<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof HttpException) throw err;
      const rec = err as { code?: string; driverError?: { code?: string } } | null;
      const code = rec?.driverError?.code ?? rec?.code;
      if (code === '23505') throw new ConflictException('Duplicate staff attendance or leave conflict');
      if (code === '22P02' || code === '22001' || code === '23503') {
        throw new BadRequestException('Invalid staff attendance input or reference');
      }
      throw new InternalServerErrorException('Staff attendance operation failed');
    }
  }

  async listRoster(
    libraryId?: string,
    query?: ManagerStaffListQueryDto,
    actor?: ManagerStaffAttendanceActor,
  ): Promise<ApiSuccess<ManagerStaffRosterItem[]>> {
    return this.runStaffOp(async () => {
      const mgr = this.assertDb().manager;
      const scope = await this.resolveScope(mgr, libraryId, actor, query?.branchId);
      const { page, limit } = normalizePageLimit(query);
      const result = await this.repository.listActiveRoster(mgr, scope.libraryId, scope.branchId, page, limit);
      return {
        success: true,
        message: 'Staff roster retrieved',
        data: result.items,
        meta: buildPaginationMeta(result.total, result.page, result.limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async listAttendance(
    libraryId: string | undefined,
    query?: ManagerStaffAttendanceQueryDto,
    actor?: ManagerStaffAttendanceActor,
  ): Promise<ApiSuccess<ManagerStaffAttendanceRecord[]>> {
    return this.runStaffOp(async () => {
      const mgr = this.assertDb().manager;
      const scope = await this.resolveScope(mgr, libraryId, actor, query?.branchId);
      const { page, limit } = normalizePageLimit(query);
      const targetDate = query?.date?.trim() || (await resolveTenantBusinessDate(mgr, scope.libraryId));
      const result = await this.repository.listAttendanceByDate(mgr, scope.libraryId, scope.branchId, targetDate, page, limit);
      return {
        success: true,
        message: 'Staff attendance retrieved',
        data: result.items,
        meta: buildPaginationMeta(result.total, result.page, result.limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async listLeaves(
    libraryId?: string,
    query?: ManagerStaffListQueryDto,
    actor?: ManagerStaffAttendanceActor,
  ): Promise<ApiSuccess<ManagerStaffLeaveRecord[]>> {
    return this.runStaffOp(async () => {
      const mgr = this.assertDb().manager;
      const scope = await this.resolveScope(mgr, libraryId, actor, query?.branchId);
      const { page, limit } = normalizePageLimit(query);
      const result = await this.repository.listLeaves(mgr, scope.libraryId, scope.branchId, page, limit);
      return {
        success: true,
        message: 'Staff leave requests retrieved',
        data: result.items,
        meta: buildPaginationMeta(result.total, result.page, result.limit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async punchOrMark(
    libraryId: string | undefined,
    dto: ManagerStaffPunchDto,
    actor?: ManagerStaffAttendanceActor,
  ): Promise<ApiSuccess<ManagerStaffAttendanceRecord>> {
    return this.runStaffOp(async () => {
      const ds = this.assertDb();
      const scope = await this.resolveScope(ds.manager, libraryId, actor, dto.branchId);
      const maxAllowedDate = new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10);
      if (dto.attendanceDate > maxAllowedDate) {
        throw new BadRequestException('attendanceDate cannot be in the future');
      }
      const requestId = randomUUID();
      const run = async (manager: EntityManager): Promise<ManagerStaffAttendanceRecord> => {
        const staff = await this.repository.getActiveBranchStaff(manager, scope.libraryId, scope.branchId, dto.staffId.toLowerCase());
        if (!staff) throw new NotFoundException('Active staff member not found in your branch');
        return this.repository.upsertPunch(manager, {
          libraryId: scope.libraryId,
          branchId: scope.branchId,
          staffId: staff.id,
          staffName: staff.name,
          attendanceDate: dto.attendanceDate,
          action: dto.action,
          status: dto.status ?? 'PRESENT',
          shiftName: dto.shiftName?.trim() || null,
          note: dto.note?.trim() || null,
          actorId: scope.actorId,
          actorRole: scope.actorRole,
          requestId,
        });
      };
      const record = typeof ds.transaction === 'function' ? await ds.transaction(run) : await run(ds.manager);
      return { success: true, message: 'Staff attendance updated', data: record, requestId, statusCode: HttpStatus.OK };
    });
  }

  async createLeaveRequest(
    libraryId: string | undefined,
    dto: ManagerStaffLeaveCreateDto,
    actor?: ManagerStaffAttendanceActor,
  ): Promise<ApiSuccess<ManagerStaffLeaveRecord>> {
    return this.runStaffOp(async () => {
      const ds = this.assertDb();
      const scope = await this.resolveScope(ds.manager, libraryId, actor, dto.branchId);
      const computedDays = computeInclusiveLeaveDays(dto.fromDate, dto.toDate);
      const requestId = randomUUID();
      const run = async (manager: EntityManager): Promise<ManagerStaffLeaveRecord> => {
        const staff = await this.repository.getActiveBranchStaff(manager, scope.libraryId, scope.branchId, dto.staffId.toLowerCase());
        if (!staff) throw new NotFoundException('Active staff member not found in your branch');
        await assertNoOverlappingLeaveTx(manager, scope.libraryId, scope.branchId, staff.id, dto.fromDate, dto.toDate);
        return this.repository.createLeaveRequest(manager, {
          libraryId: scope.libraryId,
          branchId: scope.branchId,
          staffId: staff.id,
          staffName: staff.name,
          fromDate: dto.fromDate,
          toDate: dto.toDate,
          leaveType: dto.leaveType,
          daysCount: computedDays,
          reason: dto.reason.trim(),
          actorId: scope.actorId,
          actorRole: scope.actorRole,
          requestId,
        });
      };
      const record = typeof ds.transaction === 'function' ? await ds.transaction(run) : await run(ds.manager);
      return { success: true, message: 'Leave request submitted', data: record, requestId, statusCode: HttpStatus.CREATED };
    });
  }
}
