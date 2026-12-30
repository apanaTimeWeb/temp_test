// RESPONSIBILITY: Service orchestrating seat matrix queries, allocations, locks, audit logs, and outbox events.
// FLOW: controllers -> AdminSeatsMatrixService -> AdminSeatsMatrixRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { ADMIN_SEATS_MATRIX_EVENTS } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix-events.constants.js';
import {
  ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE,
  ADMIN_SEATS_MATRIX_MESSAGES,
  SEAT_MATRIX_UUID_RE,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';
import { AdminSeatsMatrixBulkCreateDto, AdminSeatsMatrixBulkDeleteDto } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-dto/admin-seats-matrix-bulk.dto.js';
import {
  AdminSeatsMatrixAllocateSeatDto,
  AdminSeatsMatrixCreateSeatDto,
  AdminSeatsMatrixListQueryDto,
  AdminSeatsMatrixStatusUpdateDto,
  AdminSeatsMatrixUpdateShiftDto,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-dto/admin-seats-matrix.dto.js';
import {
  AdminSeatsMatrixConflictException,
  AdminSeatsMatrixDatabaseUnavailableException,
  AdminSeatsMatrixNotFoundException,
  AdminSeatsMatrixQueryFailedException,
  AdminSeatsMatrixUnauthorizedException,
  AdminSeatsMatrixValidationException,
} from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-exceptions/admin-seats-matrix.exceptions.js';
import { isValidMatrixCalendarDate } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-mappers/admin-seats-matrix.mapper.js';
import { AdminSeatsMatrixRepository } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix.repository.js';
import { AdminSeatsMatrixBulkWriteRepository } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-repositories/admin-seats-matrix-bulk-write.repository.js';
import { executeBulkCreateSeats, executeBulkDeleteSeats } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-services/admin-seats-matrix-bulk.helper.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSeatsMatrixBulkDeleteResultDomain, AdminSeatsMatrixCellDomain, AdminSeatsMatrixOptionsDomain } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-domain/admin-seats-matrix.domain.js';
import type { MatrixActorContext } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-types/admin-seats-matrix.types.js';

@Injectable()
export class AdminSeatsMatrixService {
  private readonly logger = new Logger(AdminSeatsMatrixService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminSeatsMatrixRepository,
    @Optional() @Inject(CoreQuotaPolicyService) private readonly quotaPolicy?: CoreQuotaPolicyService,
    @Optional() private readonly bulkWriteRepository?: AdminSeatsMatrixBulkWriteRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !SEAT_MATRIX_UUID_RE.test(t)) throw new AdminSeatsMatrixValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    return t;
  }

  private assertActor(actor?: MatrixActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !SEAT_MATRIX_UUID_RE.test(actorId)) throw new AdminSeatsMatrixUnauthorizedException('Authenticated actor ID is required');
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminSeatsMatrixDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminSeatsMatrixValidationException('Invalid request payload');
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminSeatsMatrixValidationException('Validation failed', errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })));
    }
    return dto;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = (err && typeof err === 'object' ? err : {}) as { code?: unknown; driverError?: { code?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    if (code === '23505') throw new AdminSeatsMatrixConflictException('Unique constraint conflict (seat code, member code, or locker already in use)');
    if (code === '22001') throw new AdminSeatsMatrixValidationException('One or more field values exceed maximum allowed length');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminSeatsMatrixValidationException('Invalid seat matrix data reference or constraint');
    const errName = err instanceof Error ? err.name : 'UnknownError';
    this.logger.error(`SEATS_MATRIX_DB_ERROR code=${code || 'NONE'} name=${errName}`);
    throw new AdminSeatsMatrixQueryFailedException();
  }

  private async emitAuditAndOutbox(
    manager: EntityManager,
    p: { libraryId: string; actorId: string; actorRole: string | null; eventType: string; resourceType?: string; resourceId: string; requestId: string; oldValue: Record<string, unknown> | null; newValue: Record<string, unknown>; payload: Record<string, unknown> },
  ): Promise<void> {
    await this.repository.writeAuditLog(manager, { libraryId: p.libraryId, actorId: p.actorId, actorRole: p.actorRole, operation: p.eventType, resourceType: p.resourceType ?? 'admin_seat', resourceId: p.resourceId, requestId: p.requestId, oldValue: p.oldValue, newValue: p.newValue });
    await this.repository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }

  /** Lists paginated real-time seat occupancy matrix cells. */
  async getMatrix(libraryId?: string, branchId?: string, query?: AdminSeatsMatrixListQueryDto): Promise<ApiSuccess<AdminSeatsMatrixCellDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    let page = 1;
    let limit = 100;
    let offset = 0;
    try {
      ({ page, limit, offset } = parseNumberedPage({ ...(query?.page !== undefined ? { page: query.page } : {}), ...(query?.limit !== undefined ? { limit: query.limit } : {}) }));
    } catch {
      throw new AdminSeatsMatrixValidationException('Invalid pagination parameters');
    }
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.getSeatMatrix(ds.manager, validLibraryId, validBranchId, limit, offset);
      return { success: true, message: ADMIN_SEATS_MATRIX_MESSAGES.RETRIEVED, data: items, meta: buildPaginationMeta(total, page, limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Updates hardware status under FOR UPDATE lock with occupancy conflict check, audit, and outbox. */
  async updateStatus(libraryId: string | undefined, seatId: string, rawInput: unknown, branchId?: string, actor?: MatrixActorContext): Promise<ApiSuccess<{ id: string; status: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminSeatsMatrixStatusUpdateDto, rawInput);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validSeatId, validBranchId);
        if (!existing) throw new AdminSeatsMatrixNotFoundException('Seat not found');
        if (dto.status === 'OCCUPIED' && !(await this.repository.hasActiveMember(manager, validLibraryId, validSeatId))) {
          throw new AdminSeatsMatrixValidationException('Cannot manually mark a seat as OCCUPIED without an active member assigned');
        }
        if ((dto.status === 'FREE' || dto.status === 'MAINTENANCE' || dto.status === 'BROKEN') && (await this.repository.hasActiveMember(manager, validLibraryId, validSeatId))) {
          throw new AdminSeatsMatrixConflictException(`Seat has an active member assigned; vacate seat before marking ${dto.status}`);
        }
        if (!(await this.repository.updateSeatStatus(manager, validLibraryId, validSeatId, dto.status, validBranchId))) throw new AdminSeatsMatrixNotFoundException('Seat not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_SEATS_MATRIX_EVENTS.STATUS_UPDATED, resourceId: validSeatId, requestId,
          oldValue: { status: existing.status }, newValue: { status: dto.status },
          payload: { libraryId: validLibraryId, branchId: existing.branch_id, seatId: validSeatId, status: dto.status },
        });
        return { success: true, message: ADMIN_SEATS_MATRIX_MESSAGES.STATUS_UPDATED, data: { id: validSeatId, status: dto.status }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists shift, plan, and free locker options for allocation modals. */
  async getOptions(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminSeatsMatrixOptionsDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      return { success: true, message: ADMIN_SEATS_MATRIX_MESSAGES.OPTIONS_RETRIEVED, data: await this.repository.getMatrixOptions(ds.manager, validLibraryId, validBranchId), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Allocates a locked free seat to a member with optional FREE locker claim, audit, and outbox. */
  async allocateSeat(libraryId: string | undefined, seatId: string, rawInput: unknown, branchId?: string, actor?: MatrixActorContext): Promise<ApiSuccess<{ id: string; status: string; memberId: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminSeatsMatrixAllocateSeatDto, rawInput);
    if (!dto.studentName.trim()) throw new AdminSeatsMatrixValidationException('Valid studentName is required');
    if (dto.expiryDate !== undefined) {
      const trimmedExpiry = dto.expiryDate.trim();
      if (!isValidMatrixCalendarDate(trimmedExpiry)) {
        throw new AdminSeatsMatrixValidationException('Invalid expiryDate; expected YYYY-MM-DD');
      }
      const todayIso = new Intl.DateTimeFormat('en-CA', {
        timeZone: ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
      if (trimmedExpiry < todayIso) {
        throw new AdminSeatsMatrixValidationException('expiryDate cannot be in the past');
      }
    }
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const seat = await this.repository.findForUpdate(manager, validLibraryId, validSeatId, validBranchId);
        if (!seat) throw new AdminSeatsMatrixNotFoundException('Seat not found');
        const result = await this.repository.allocateSeat(manager, validLibraryId, seat, dto, this.quotaPolicy);
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_SEATS_MATRIX_EVENTS.SEAT_ALLOCATED, resourceId: validSeatId, requestId,
          oldValue: { status: seat.status }, newValue: { status: 'OCCUPIED', memberId: result.memberId },
          payload: { libraryId: validLibraryId, branchId: seat.branch_id, seatId: validSeatId, memberId: result.memberId },
        });
        return { success: true, message: ADMIN_SEATS_MATRIX_MESSAGES.SEAT_ALLOCATED, data: result, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Releases an allocated seat under FOR UPDATE lock with audit trail and outbox event. */
  async vacateSeat(libraryId: string | undefined, seatId: string, branchId?: string, actor?: MatrixActorContext): Promise<ApiSuccess<{ id: string; status: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const seat = await this.repository.findForUpdate(manager, validLibraryId, validSeatId, validBranchId);
        if (!seat) throw new AdminSeatsMatrixNotFoundException('Seat not found');
        if (!(await this.repository.vacateSeat(manager, validLibraryId, validSeatId, validBranchId))) throw new AdminSeatsMatrixNotFoundException('Seat not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_SEATS_MATRIX_EVENTS.SEAT_VACATED, resourceId: validSeatId, requestId,
          oldValue: { status: seat.status }, newValue: { status: 'FREE' },
          payload: { libraryId: validLibraryId, branchId: seat.branch_id, seatId: validSeatId },
        });
        return { success: true, message: ADMIN_SEATS_MATRIX_MESSAGES.SEAT_VACATED, data: { id: validSeatId, status: 'FREE' }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Updates shift under FOR UPDATE lock with shift ownership check, audit trail, and outbox event. */
  async updateSeatShift(libraryId: string | undefined, seatId: string, rawInput: unknown, branchId?: string, actor?: MatrixActorContext): Promise<ApiSuccess<{ id: string; shiftId: string | null; shiftName: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminSeatsMatrixUpdateShiftDto, rawInput);
    if (!dto.shiftName.trim()) throw new AdminSeatsMatrixValidationException('Valid shiftName is required');
    const shiftId = dto.shiftId?.toLowerCase();
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const seat = await this.repository.findForUpdate(manager, validLibraryId, validSeatId, validBranchId);
        if (!seat) throw new AdminSeatsMatrixNotFoundException('Seat not found');
        if (shiftId && !(await this.repository.shiftExists(manager, validLibraryId, seat.branch_id, shiftId))) throw new AdminSeatsMatrixNotFoundException('Shift not found in branch');
        const updated = await this.repository.updateSeatShift(manager, validLibraryId, validSeatId, seat.branch_id, dto.shiftName, shiftId);
        await this.emitAuditAndOutbox(manager, { libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_SEATS_MATRIX_EVENTS.SHIFT_UPDATED, resourceId: validSeatId, requestId, oldValue: { shiftId: seat.shift_id ?? null }, newValue: { shiftId: updated.shiftId, shiftName: updated.shiftName }, payload: { libraryId: validLibraryId, branchId: seat.branch_id, seatId: validSeatId, shiftId: updated.shiftId } });
        return { success: true, message: ADMIN_SEATS_MATRIX_MESSAGES.SHIFT_UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) { this.mapPgError(err); }
  }

  /** Creates a seat atomically from the matrix workflow with branch check, audit, and outbox. */
  async createSeat(libraryId: string | undefined, rawInput: unknown, authorizedBranchId?: string, actor?: MatrixActorContext): Promise<ApiSuccess<{ id: string; libraryId: string; branchId: string; seatCode: string; zoneLabel: string | null; status: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminSeatsMatrixCreateSeatDto, rawInput);
    if (!dto.seatCode.trim()) throw new AdminSeatsMatrixValidationException('Seat code must not be blank');
    const targetBranchId = this.assertUuid(authorizedBranchId ?? dto.branchId, 'branchId');
    const requestId = randomUUID();
    try {
      return await this.assertDb().transaction(async (manager) => {
        if (!(await this.repository.branchExists(manager, validLibraryId, targetBranchId))) throw new AdminSeatsMatrixNotFoundException('Branch not found');
        if (this.quotaPolicy) await this.quotaPolicy.assertCanCreate({ executor: manager, libraryId: validLibraryId, resource: 'SEATS', delta: 1 });
        const created = await this.repository.createSeat(manager, validLibraryId, targetBranchId, dto.seatCode.trim().toUpperCase(), dto.zoneLabel?.trim() || null, dto.status ?? 'FREE');
        await this.emitAuditAndOutbox(manager, { libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_SEATS_MATRIX_EVENTS.SEAT_CREATED, resourceId: created.id, requestId, oldValue: null, newValue: { seatCode: created.seatCode, status: created.status, branchId: targetBranchId }, payload: { libraryId: validLibraryId, branchId: targetBranchId, seatId: created.id, seatCode: created.seatCode } });
        return { success: true, message: ADMIN_SEATS_MATRIX_MESSAGES.SEAT_CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) { this.mapPgError(err); }
  }

  /** Atomically bulk-creates seats (max 1000 per request) in one transaction respecting plan seat_limit & branch capacity. */
  async bulkCreateSeats(libraryId: string | undefined, rawInput: unknown, actor?: MatrixActorContext): Promise<ApiSuccess<{ createdIds: string[]; createdCodes: string[]; skippedCodes: string[]; totalCreated: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminSeatsMatrixBulkCreateDto, rawInput);
    this.assertUuid(dto.branchId, 'branchId');
    try {
      return await executeBulkCreateSeats({ ds: this.assertDb(), repository: this.repository, bulkWriteRepository: this.bulkWriteRepository, quotaPolicy: this.quotaPolicy, libraryId: validLibraryId, actorId, actorRole, dto });
    } catch (err) { this.mapPgError(err); }
  }

  /** Bulk soft-deletes unoccupied FREE seats in a branch range (max 1000 per batch); skips occupied/maintenance seats. */
  async bulkDeleteSeats(libraryId: string | undefined, rawInput: unknown, actor?: MatrixActorContext): Promise<ApiSuccess<AdminSeatsMatrixBulkDeleteResultDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminSeatsMatrixBulkDeleteDto, rawInput);
    try {
      return await executeBulkDeleteSeats({ ds: this.assertDb(), repository: this.repository, bulkWriteRepository: this.bulkWriteRepository, libraryId: validLibraryId, actorId, actorRole, dto });
    } catch (err) { this.mapPgError(err); }
  }
}
