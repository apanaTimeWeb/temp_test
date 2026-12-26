// RESPONSIBILITY: Service orchestrating seat CRUD, locks, tenant checks, audit logs, and outbox events.
// FLOW: controllers -> AdminSeatsManagementService -> read/write repositories

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { ADMIN_SEATS_MANAGEMENT_EVENTS } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-constants/admin-seats-management-events.constants.js';
import {
  ADMIN_SEATS_MANAGEMENT_MESSAGES,
  SEAT_UUID_RE,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-constants/admin-seats-management.constants.js';
import {
  AdminSeatsCreateRequestDto,
  AdminSeatsUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-dto/admin-seats-management.dto.js';
import {
  AdminSeatsManagementConflictException,
  AdminSeatsManagementDatabaseUnavailableException,
  AdminSeatsManagementNotFoundException,
  AdminSeatsManagementTransactionFailedException,
  AdminSeatsManagementUnauthorizedException,
  AdminSeatsManagementValidationException,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-exceptions/admin-seats-management.exceptions.js';
import { isValidSeatCalendarDate } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management.mapper.js';
import { AdminSeatsManagementReadRepository } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-read.repository.js';
import { AdminSeatsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-write.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSeatsManagementDomain } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-domain/admin-seats-management.domain.js';
import type { AdminSeatActorContext, AdminSeatShiftOption } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-types/admin-seats-management.types.js';

@Injectable()
export class AdminSeatsManagementService {
  private readonly logger = new Logger(AdminSeatsManagementService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSeatsManagementReadRepository,
    private readonly writeRepository: AdminSeatsManagementWriteRepository,
    @Inject(CoreQuotaPolicyService) private readonly quotaPolicy: CoreQuotaPolicyService,
  ) {}

  private assertUuid(value: string | undefined, field: string): string {
    const trimmed = value?.trim().toLowerCase();
    if (!trimmed || !SEAT_UUID_RE.test(trimmed)) {
      throw new AdminSeatsManagementValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    }
    return trimmed;
  }

  private assertActor(actor?: AdminSeatActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !SEAT_UUID_RE.test(actorId)) throw new AdminSeatsManagementUnauthorizedException('Authenticated actor ID is required');
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminSeatsManagementDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminSeatsManagementValidationException('Invalid request payload');
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminSeatsManagementValidationException('Validation failed', errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })));
    }
    return dto;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = (err && typeof err === 'object' ? err : {}) as { code?: unknown; driverError?: { code?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    if (code === '23505') throw new AdminSeatsManagementConflictException('Seat code already exists in this branch');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminSeatsManagementValidationException('Invalid seat data reference or constraint');
    const errName = err instanceof Error ? err.name : 'UnknownError';
    this.logger.error(`SEATS_MANAGEMENT_DB_ERROR code=${code || 'NONE'} name=${errName}`);
    throw new AdminSeatsManagementTransactionFailedException();
  }

  private async emitAuditAndOutbox(
    manager: EntityManager,
    p: { libraryId: string; actorId: string; actorRole: string | null; eventType: string; resourceId: string; requestId: string; oldValue: Record<string, unknown> | null; newValue: Record<string, unknown>; payload: Record<string, unknown> },
  ): Promise<void> {
    await this.writeRepository.writeAuditLog(manager, { libraryId: p.libraryId, actorId: p.actorId, actorRole: p.actorRole, operation: p.eventType, resourceType: 'admin_seat', resourceId: p.resourceId, requestId: p.requestId, oldValue: p.oldValue, newValue: p.newValue });
    await this.writeRepository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }

  /** Lists tenant-scoped physical seats with escaped search and deterministic sorting. */
  async listSeats(libraryId?: string, branchId?: string, status?: string, page?: number, limit?: number, search?: string): Promise<ApiSuccess<AdminSeatsManagementDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), limit: limit ?? 50 });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.readRepository.listByLibraryId(ds.manager, { libraryId: validLibraryId, branchId: validBranchId, status: status?.trim().toUpperCase() || undefined, page: safePage, limit: safeLimit, search: search?.trim() || undefined });
      return { success: true, message: ADMIN_SEATS_MANAGEMENT_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists active tenant/branch shifts for seat shift dropdown without cross-module coupling. */
  async listShifts(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminSeatShiftOption[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const items = await this.readRepository.listShiftsByLibraryId(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: ADMIN_SEATS_MANAGEMENT_MESSAGES.LISTED, data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Creates a seat atomically with branch/shift ownership checks, audit trail, and outbox event. */
  async createSeat(libraryId: string | undefined, rawInput: unknown, actor?: AdminSeatActorContext): Promise<ApiSuccess<AdminSeatsManagementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminSeatsCreateRequestDto, rawInput);
    if (!dto.seatCode.trim()) throw new AdminSeatsManagementValidationException('Seat code must not be blank');
    const branchId = dto.branchId.toLowerCase();
    const shiftId = dto.shiftId?.toLowerCase() ?? null;
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (!(await this.readRepository.branchExists(manager, validLibraryId, branchId))) throw new AdminSeatsManagementNotFoundException('Branch not found');
        if (shiftId && !(await this.readRepository.shiftExists(manager, validLibraryId, shiftId, branchId))) throw new AdminSeatsManagementNotFoundException('Shift not found in this branch');
        await this.quotaPolicy.assertCanCreate({ executor: manager, libraryId: validLibraryId, resource: 'SEATS', delta: 1 });
        const created = await this.writeRepository.createSeat(manager, {
          libraryId: validLibraryId, branchId, seatCode: dto.seatCode.trim().toUpperCase(),
          zoneLabel: (dto.zoneLabel ?? dto.floorLabel)?.trim() ?? null, shiftId,
          status: dto.status ?? 'FREE', maintenanceNote: dto.maintenanceNote?.trim() ?? null,
        });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_SEATS_MANAGEMENT_EVENTS.CREATED, resourceId: created.id, requestId,
          oldValue: null,
          newValue: { seatCode: created.seatCode, zoneLabel: created.zoneLabel, shiftId: created.shiftId, status: created.status, branchId: created.branchId, maintenanceNote: created.maintenanceNote },
          payload: { libraryId: validLibraryId, branchId: created.branchId, seatId: created.id, seatCode: created.seatCode },
        });
        return { success: true, message: ADMIN_SEATS_MANAGEMENT_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Updates a seat under FOR UPDATE lock with shift check, calendar date validation, audit, and outbox. */
  async updateSeat(libraryId: string | undefined, seatId: string, rawInput: unknown, branchId?: string, actor?: AdminSeatActorContext): Promise<ApiSuccess<AdminSeatsManagementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminSeatsUpdateRequestDto, rawInput);
    const hasUpdatableField =
      dto.seatCode !== undefined ||
      dto.zoneLabel !== undefined ||
      dto.floorLabel !== undefined ||
      dto.shiftId !== undefined ||
      dto.status !== undefined ||
      dto.maintenanceNote !== undefined ||
      dto.lastMaintenanceDate !== undefined;
    if (!hasUpdatableField) {
      throw new AdminSeatsManagementValidationException('At least one updatable seat field is required');
    }
    if (dto.seatCode !== undefined && !dto.seatCode.trim()) throw new AdminSeatsManagementValidationException('Seat code must not be blank');
    if (dto.lastMaintenanceDate !== undefined && !isValidSeatCalendarDate(dto.lastMaintenanceDate.trim())) {
      throw new AdminSeatsManagementValidationException('Invalid lastMaintenanceDate; expected YYYY-MM-DD');
    }
    const shiftId = dto.shiftId === undefined ? undefined : dto.shiftId === null ? null : dto.shiftId.toLowerCase();
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.readRepository.findForUpdate(manager, validLibraryId, validSeatId, validBranchId);
        if (!existing) throw new AdminSeatsManagementNotFoundException('Seat not found');
        if (shiftId && !(await this.readRepository.shiftExists(manager, validLibraryId, shiftId, existing.branch_id))) throw new AdminSeatsManagementNotFoundException('Shift not found in this branch');
        const isUnsafeStatusChange =
          dto.status !== undefined &&
          (dto.status === 'FREE' || dto.status === 'MAINTENANCE' || dto.status === 'BROKEN');
        const isSeatCodeChange =
          dto.seatCode !== undefined && dto.seatCode.trim().toUpperCase() !== existing.seat_code.toUpperCase();
        const isShiftChange =
          shiftId !== undefined && shiftId !== (existing.shift_id?.toLowerCase() ?? null);
        const isBranchChange = validBranchId !== undefined && validBranchId !== existing.branch_id.toLowerCase();
        if (
          (isUnsafeStatusChange || isSeatCodeChange || isShiftChange || isBranchChange) &&
          (await this.readRepository.hasActiveOccupant(manager, validLibraryId, validSeatId, existing.branch_id))
        ) {
          throw new AdminSeatsManagementConflictException(
            'Unassign active student before changing seat status, code, shift, or branch',
          );
        }
        const rawZone = dto.zoneLabel !== undefined ? dto.zoneLabel : dto.floorLabel;
        const zoneLabel = rawZone === undefined ? undefined : rawZone === null ? null : rawZone.trim();
        const maintenanceNote = dto.maintenanceNote === undefined ? undefined : dto.maintenanceNote === null ? null : dto.maintenanceNote.trim();
        const updated = await this.writeRepository.updateSeat(manager, validLibraryId, validSeatId, {
          seatCode: dto.seatCode?.trim().toUpperCase(), zoneLabel,
          shiftId, status: dto.status, maintenanceNote,
          lastMaintenanceDate: dto.lastMaintenanceDate?.trim(),
        }, validBranchId);
        if (!updated) throw new AdminSeatsManagementNotFoundException('Seat not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_SEATS_MANAGEMENT_EVENTS.UPDATED, resourceId: updated.id, requestId,
          oldValue: { seatCode: existing.seat_code, zoneLabel: existing.zone_label, shiftId: existing.shift_id, status: existing.status, maintenanceNote: existing.maintenance_note, lastMaintenanceDate: existing.last_maintenance_date },
          newValue: { seatCode: updated.seatCode, zoneLabel: updated.zoneLabel, shiftId: updated.shiftId, status: updated.status, maintenanceNote: updated.maintenanceNote, lastMaintenanceDate: updated.lastMaintenanceDate },
          payload: { libraryId: validLibraryId, branchId: updated.branchId, seatId: updated.id, status: updated.status },
        });
        return { success: true, message: ADMIN_SEATS_MANAGEMENT_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Soft-deletes a seat under FOR UPDATE lock after verifying no active occupant exists. */
  async deleteSeat(libraryId: string | undefined, seatId: string, branchId?: string, actor?: AdminSeatActorContext): Promise<ApiSuccess<{ deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validSeatId = this.assertUuid(seatId, 'seatId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.readRepository.findForUpdate(manager, validLibraryId, validSeatId, validBranchId);
        if (!existing) throw new AdminSeatsManagementNotFoundException('Seat not found');
        if (await this.readRepository.hasActiveOccupant(manager, validLibraryId, validSeatId, existing.branch_id)) {
          throw new AdminSeatsManagementValidationException('Unassign active student before deleting seat');
        }
        const deleted = await this.writeRepository.softDeleteSeat(manager, validLibraryId, validSeatId, validBranchId);
        if (!deleted) throw new AdminSeatsManagementNotFoundException('Seat not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_SEATS_MANAGEMENT_EVENTS.DELETED, resourceId: validSeatId, requestId,
          oldValue: { seatCode: existing.seat_code, zoneLabel: existing.zone_label, shiftId: existing.shift_id, status: existing.status, branchId: existing.branch_id }, newValue: { deleted: true },
          payload: { libraryId: validLibraryId, branchId: existing.branch_id, seatId: validSeatId },
        });
        return { success: true, message: ADMIN_SEATS_MANAGEMENT_MESSAGES.DELETED, data: { deleted: true }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
