// RESPONSIBILITY: Service orchestrating branch shift CRUD, row locking, validation, audit logs, and outbox events.
// FLOW: controllers -> AdminShiftsManagementService -> repositories -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { ADMIN_SHIFTS_MANAGEMENT_EVENTS } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management-events.constants.js';
import {
  ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY,
  ADMIN_SHIFTS_MANAGEMENT_MESSAGES,
  ADMIN_SHIFTS_MANAGEMENT_UUID_RE,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management.constants.js';
import {
  AdminShiftsCreateRequestDto,
  AdminShiftsManagementListQueryDto,
  AdminShiftsUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-dto/admin-shifts-management.dto.js';
import {
  AdminShiftsManagementConflictException,
  AdminShiftsManagementDatabaseUnavailableException,
  AdminShiftsManagementNotFoundException,
  AdminShiftsManagementTransactionFailedException,
  AdminShiftsManagementUnauthorizedException,
  AdminShiftsManagementValidationException,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-exceptions/admin-shifts-management.exceptions.js';
import { extractShiftPgErrorCode } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management.mapper.js';
import { AdminShiftsManagementReadRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-read.repository.js';
import { AdminShiftsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-write.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminShiftsManagementDomain } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-domain/admin-shifts-management.domain.js';
import type { AdminShiftsManagementActor } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-types/admin-shifts-management.types.js';

@Injectable()
export class AdminShiftsManagementService {
  private readonly logger = new Logger(AdminShiftsManagementService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminShiftsManagementReadRepository,
    private readonly writeRepository: AdminShiftsManagementWriteRepository,
  ) {}

  private assertUuid(value: string | undefined, field: string): string {
    const trimmed = value?.trim();
    if (!trimmed || !ADMIN_SHIFTS_MANAGEMENT_UUID_RE.test(trimmed)) {
      throw new AdminShiftsManagementValidationException(`Valid ${field} UUID is required`, { [field]: [`Valid ${field} UUID is required`] });
    }
    return trimmed.toLowerCase();
  }

  private assertActor(actor?: AdminShiftsManagementActor): { actorId: string; actorRole: string } {
    const actorId = actor?.actorId?.trim();
    if (!actorId || !ADMIN_SHIFTS_MANAGEMENT_UUID_RE.test(actorId)) throw new AdminShiftsManagementUnauthorizedException();
    return { actorId: actorId.toLowerCase(), actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminShiftsManagementDatabaseUnavailableException();
    return this.dataSource;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractShiftPgErrorCode(err);
    if (code === '23505') throw new AdminShiftsManagementConflictException('Shift unique constraint conflict in this branch');
    if (code === '22001' || code === '22P02' || code === '22003' || code === '23503' || code === '23514') {
      throw new AdminShiftsManagementValidationException('Invalid database input or constraint violation');
    }
    this.logger.error(`SHIFTS_MANAGEMENT_DB_ERROR code=${code || 'NONE'} name=${err instanceof Error ? err.name : 'UnknownError'}`);
    throw new AdminShiftsManagementTransactionFailedException();
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown, fallback: string): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminShiftsManagementValidationException(fallback);
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length === 0) return dto;
    const validationErrors: Record<string, string[]> = {};
    for (const err of errors) validationErrors[err.property] = Object.values(err.constraints ?? {});
    throw new AdminShiftsManagementValidationException('Validation failed', validationErrors);
  }

  private async recordMutation(
    manager: EntityManager,
    p: {
      libraryId: string;
      actor: { actorId: string; actorRole: string };
      eventType: string;
      resourceId: string;
      requestId: string;
      reason: string;
      oldValue?: Record<string, unknown> | null;
      newValue?: Record<string, unknown> | null;
      payload: Record<string, unknown>;
    },
  ): Promise<void> {
    await this.writeRepository.writeAuditLog(manager, {
      libraryId: p.libraryId, actorId: p.actor.actorId, actorRole: p.actor.actorRole,
      operation: p.eventType, resourceId: p.resourceId, requestId: p.requestId,
      reason: p.reason, oldValue: p.oldValue ?? null, newValue: p.newValue ?? null,
    });
    await this.writeRepository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }

  /** Lists shifts for tenant/branch with bounded pagination. */
  async listShifts(libraryId?: string, branchId?: string, query?: AdminShiftsManagementListQueryDto): Promise<ApiSuccess<AdminShiftsManagementDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    let page = 1;
    let limit = 100;
    let offset = 0;
    try {
      ({ page, limit, offset } = parseNumberedPage({
        ...(query?.page !== undefined ? { page: query.page } : {}),
        ...(query?.limit !== undefined ? { limit: query.limit } : {}),
      }));
    } catch {
      throw new AdminShiftsManagementValidationException('Invalid pagination parameters');
    }
    try {
      const { items, total } = await this.readRepository.listByLibraryId(this.assertDb().manager, validLibraryId, validBranchId, limit, offset);
      return {
        success: true, message: ADMIN_SHIFTS_MANAGEMENT_MESSAGES.LISTED, data: items,
        meta: buildPaginationMeta(total, page, limit), requestId: randomUUID(), statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Creates a branch shift atomically with actor check, branch ownership, audit log, and outbox event. */
  async createShift(libraryId: string | undefined, rawInput: unknown, actor?: AdminShiftsManagementActor): Promise<ApiSuccess<AdminShiftsManagementDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const dto = this.validateDto(AdminShiftsCreateRequestDto, rawInput, 'Invalid shift payload');
    if (dto.name.trim().length === 0) throw new AdminShiftsManagementValidationException('Shift name must not be blank');
    if (dto.startTime === dto.endTime) {
      throw new AdminShiftsManagementValidationException('Shift startTime and endTime must differ', { endTime: ['endTime must differ from startTime'] });
    }
    const requestId = randomUUID();
    try {
      return await this.assertDb().transaction(async (manager) => {
        const branchId = dto.branchId.toLowerCase();
        const branchOk = await this.readRepository.branchExists(manager, validLibraryId, branchId);
        if (!branchOk) throw new AdminShiftsManagementNotFoundException();
        const overlap = await this.readRepository.findOverlappingShift(manager, validLibraryId, branchId, dto.startTime, dto.endTime, dto.name.trim());
        if (overlap) {
          throw new AdminShiftsManagementConflictException(`Shift timing overlaps with existing shift "${overlap.name}" (${overlap.startTime}–${overlap.endTime}) in this branch`);
        }
        const created = await this.writeRepository.createShift(manager, {
          libraryId: validLibraryId, branchId, name: dto.name.trim(), startTime: dto.startTime,
          endTime: dto.endTime, monthlyFeeMinor: dto.monthlyFeeMinor, currency: dto.currency ?? ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY, capacity: dto.capacity ?? 0,
        });
        await this.recordMutation(manager, {
          libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_SHIFTS_MANAGEMENT_EVENTS.CREATED,
          resourceId: created.id, requestId, reason: `Created shift ${created.name} (${created.startTime}-${created.endTime}, capacity=${created.capacity})`,
          newValue: { name: created.name, startTime: created.startTime, endTime: created.endTime, capacity: created.capacity, monthlyFeeMinor: created.monthlyFeeMinor },
          payload: { libraryId: validLibraryId, branchId, shiftId: created.id, actorId: verifiedActor.actorId, requestId },
        });
        return { success: true, message: ADMIN_SHIFTS_MANAGEMENT_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Updates a branch shift atomically with FOR UPDATE lock, audit log, and outbox event. */
  async updateShift(
    libraryId: string | undefined,
    shiftId: string,
    rawInput: unknown,
    branchId?: string,
    actor?: AdminShiftsManagementActor,
  ): Promise<ApiSuccess<AdminShiftsManagementDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validShiftId = this.assertUuid(shiftId, 'shiftId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const dto = this.validateDto(AdminShiftsUpdateRequestDto, rawInput, 'Invalid shift update payload');
    if (dto.name === undefined && dto.startTime === undefined && dto.endTime === undefined && dto.monthlyFeeMinor === undefined && dto.capacity === undefined && dto.status === undefined) {
      throw new AdminShiftsManagementValidationException('At least one field must be provided for update');
    }
    if (dto.name !== undefined && dto.name.trim().length < 2) throw new AdminShiftsManagementValidationException('Shift name must be at least 2 characters');
    const requestId = randomUUID();
    try {
      return await this.assertDb().transaction(async (manager) => {
        const existing = await this.readRepository.findByIdForUpdate(manager, validLibraryId, validShiftId, validBranchId);
        if (!existing) throw new AdminShiftsManagementNotFoundException();
        const nextStart = dto.startTime ?? existing.startTime;
        const nextEnd = dto.endTime ?? existing.endTime;
        if (nextStart === nextEnd) throw new AdminShiftsManagementValidationException('Shift startTime and endTime must differ');
        const nextName = dto.name?.trim() ?? existing.name;
        const nextStatus = dto.status ?? existing.status;
        if (nextStatus === 'ACTIVE' && (dto.startTime !== undefined || dto.endTime !== undefined || dto.status === 'ACTIVE')) {
          const overlap = await this.readRepository.findOverlappingShift(manager, validLibraryId, existing.branchId, nextStart, nextEnd, nextName, validShiftId);
          if (overlap) {
            throw new AdminShiftsManagementConflictException(`Shift timing overlaps with existing shift "${overlap.name}" (${overlap.startTime}–${overlap.endTime}) in this branch`);
          }
        }
        if (dto.status === 'INACTIVE' && existing.status === 'ACTIVE') {
          if (await this.readRepository.hasActiveMembers(manager, validLibraryId, validShiftId)) {
            throw new AdminShiftsManagementConflictException('Cannot deactivate a shift with active assigned members');
          }
        }
        if (dto.capacity !== undefined && dto.capacity > 0 && existing.occupancy !== undefined && dto.capacity < existing.occupancy) {
          throw new AdminShiftsManagementConflictException(`Cannot shrink shift capacity (${dto.capacity}) below active occupancy (${existing.occupancy})`);
        }
        const updated = await this.writeRepository.updateShift(
          manager, validLibraryId, validShiftId,
          { name: dto.name?.trim(), startTime: dto.startTime, endTime: dto.endTime, monthlyFeeMinor: dto.monthlyFeeMinor, capacity: dto.capacity, status: dto.status },
          validBranchId,
        );
        if (!updated) throw new AdminShiftsManagementNotFoundException();
        await this.recordMutation(manager, {
          libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_SHIFTS_MANAGEMENT_EVENTS.UPDATED,
          resourceId: updated.id, requestId, reason: `Updated shift ${updated.name} (status=${updated.status}, capacity=${updated.capacity})`,
          oldValue: { name: existing.name, startTime: existing.startTime, endTime: existing.endTime, capacity: existing.capacity, status: existing.status, monthlyFeeMinor: existing.monthlyFeeMinor, currency: existing.currency },
          newValue: { name: updated.name, startTime: updated.startTime, endTime: updated.endTime, capacity: updated.capacity, status: updated.status, monthlyFeeMinor: updated.monthlyFeeMinor, currency: updated.currency },
          payload: { libraryId: validLibraryId, branchId: updated.branchId, shiftId: updated.id, actorId: verifiedActor.actorId, requestId },
        });
        return { success: true, message: ADMIN_SHIFTS_MANAGEMENT_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Soft-deletes a shift atomically under FOR UPDATE lock after verifying no active members remain. */
  async deleteShift(libraryId: string | undefined, shiftId: string, branchId?: string, actor?: AdminShiftsManagementActor): Promise<ApiSuccess<{ deleted: boolean }>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validShiftId = this.assertUuid(shiftId, 'shiftId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const requestId = randomUUID();
    try {
      return await this.assertDb().transaction(async (manager) => {
        const existing = await this.readRepository.findByIdForUpdate(manager, validLibraryId, validShiftId, validBranchId);
        if (!existing) throw new AdminShiftsManagementNotFoundException();
        const hasMembers = await this.readRepository.hasActiveMembers(manager, validLibraryId, validShiftId);
        if (hasMembers) throw new AdminShiftsManagementConflictException('Cannot delete a shift with active assigned members');
        const deleted = await this.writeRepository.softDeleteShift(manager, validLibraryId, validShiftId, validBranchId);
        if (!deleted) throw new AdminShiftsManagementNotFoundException();
        await this.recordMutation(manager, {
          libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_SHIFTS_MANAGEMENT_EVENTS.DELETED,
          resourceId: validShiftId, requestId, reason: `Soft-deleted shift ${existing.name}`,
          oldValue: { name: existing.name, status: existing.status }, newValue: { deleted: true },
          payload: { libraryId: validLibraryId, branchId: existing.branchId, shiftId: validShiftId, actorId: verifiedActor.actorId, requestId },
        });
        return { success: true, message: ADMIN_SHIFTS_MANAGEMENT_MESSAGES.DELETED, data: { deleted: true }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
