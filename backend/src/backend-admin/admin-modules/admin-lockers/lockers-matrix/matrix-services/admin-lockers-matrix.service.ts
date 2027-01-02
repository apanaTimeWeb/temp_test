// RESPONSIBILITY: Service orchestrating locker matrix queries, bulk generation, allotment, policy, audit, and outbox.
// FLOW: controllers -> AdminLockersMatrixService -> repositories

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { ADMIN_LOCKERS_MATRIX_DEFAULT_CURRENCY, ADMIN_LOCKERS_MATRIX_EVENTS, ADMIN_LOCKERS_MATRIX_MESSAGES, LOCKER_UUID_RE } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-constants/admin-lockers-matrix.constants.js';
import { AdminLockersBulkCreateDto } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-dto/admin-lockers-matrix-bulk.dto.js';
import { AdminLockersCreateDto, AdminLockersUpdateDto, AdminLockersUpsertPolicyDto } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-dto/admin-lockers-matrix.dto.js';
import {
  AdminLockersMatrixConflictException,
  AdminLockersMatrixDatabaseUnavailableException,
  AdminLockersMatrixNotFoundException,
  AdminLockersMatrixTransactionFailedException,
  AdminLockersMatrixUnauthorizedException,
  AdminLockersMatrixValidationException,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-exceptions/admin-lockers-matrix.exceptions.js';
import { isValidLockerCalendarDate } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-mappers/admin-lockers-matrix.mapper.js';
import { AdminLockersMatrixRepository } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix.repository.js';
import { AdminLockersMatrixBulkWriteRepository } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-bulk-write.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminLockerPolicyDomain, AdminLockersBulkDeleteResultDomain, AdminLockersBulkResultDomain, AdminLockersMatrixDomain } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';
import type { AdminLockersActorContext } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-types/admin-lockers-matrix.types.js';

@Injectable()
export class AdminLockersMatrixService {
  private readonly logger = new Logger(AdminLockersMatrixService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminLockersMatrixRepository,
    @Optional() private readonly bulkWriteRepository?: AdminLockersMatrixBulkWriteRepository,
    @Optional() @Inject(CoreQuotaPolicyService) private readonly quotaPolicy?: CoreQuotaPolicyService,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !LOCKER_UUID_RE.test(t)) throw new AdminLockersMatrixValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    return t;
  }

  private assertActor(actor?: AdminLockersActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !LOCKER_UUID_RE.test(actorId)) throw new AdminLockersMatrixUnauthorizedException('Authenticated actor ID is required');
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminLockersMatrixDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminLockersMatrixValidationException('Invalid request payload');
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const details = errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' }));
      throw new AdminLockersMatrixValidationException('Validation failed', details);
    }
    return dto;
  }

  private assertCalendarDate(raw: string | undefined, field: string): string | undefined {
    const t = raw?.trim();
    if (!t) return undefined;
    if (!isValidLockerCalendarDate(t)) throw new AdminLockersMatrixValidationException(`Invalid ${field}; expected YYYY-MM-DD`);
    return t;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = (err && typeof err === 'object' ? err : {}) as { code?: unknown; driverError?: { code?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    if (code === '23505') throw new AdminLockersMatrixConflictException('Locker code or policy already exists');
    if (code === '22P02' || code === '23503' || code === '23514') throw new AdminLockersMatrixValidationException('Invalid locker data reference or constraint');
    this.logger.error(`LOCKERS_MATRIX_DB_ERROR name=${err instanceof Error ? err.name : typeof err} pgCode=${code || 'none'}`);
    throw new AdminLockersMatrixTransactionFailedException();
  }

  private async emitAuditAndOutbox(
    manager: EntityManager,
    p: { libraryId: string; actorId: string; actorRole: string | null; eventType: string; resourceType: string; resourceId: string; requestId: string; oldValue: Record<string, unknown> | null; newValue: Record<string, unknown>; payload: Record<string, unknown> },
  ): Promise<void> {
    await this.repository.writeAuditLog(manager, { libraryId: p.libraryId, actorId: p.actorId, actorRole: p.actorRole, operation: p.eventType, resourceType: p.resourceType, resourceId: p.resourceId, requestId: p.requestId, oldValue: p.oldValue, newValue: p.newValue });
    await this.repository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }

  /** Lists tenant-scoped lockers with escaped search and deterministic sorting. */
  async listLockers(libraryId?: string, branchId?: string, status?: string, page?: number, limit?: number, search?: string): Promise<ApiSuccess<AdminLockersMatrixDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), limit: limit ?? 50 });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, { libraryId: validLibraryId, branchId: validBranchId, status: status?.trim() || undefined, page: safePage, limit: safeLimit, search: search?.trim() || undefined });
      return { success: true, message: ADMIN_LOCKERS_MATRIX_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Creates a single FREE locker in a verified branch with audit and outbox. */
  async createLocker(libraryId: string | undefined, rawInput: unknown, actor?: AdminLockersActorContext): Promise<ApiSuccess<AdminLockersMatrixDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminLockersCreateDto, rawInput);
    const lockerCode = dto.lockerCode.trim().toUpperCase();
    if (!lockerCode) throw new AdminLockersMatrixValidationException('Locker code must not be blank');
    const branchId = dto.branchId.toLowerCase();
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (!(await this.repository.branchExists(manager, validLibraryId, branchId))) throw new AdminLockersMatrixNotFoundException('Branch not found');
        if (this.quotaPolicy) await this.quotaPolicy.assertCanCreate({ executor: manager, libraryId: validLibraryId, resource: 'LOCKERS', delta: 1 });
        const created = await this.repository.createLocker(manager, validLibraryId, branchId, lockerCode);
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_LOCKERS_MATRIX_EVENTS.CREATED, resourceType: 'admin_locker', resourceId: created.id, requestId,
          oldValue: null, newValue: { lockerCode: created.lockerCode, status: created.status },
          payload: { libraryId: validLibraryId, branchId, lockerId: created.id, lockerCode: created.lockerCode },
        });
        return { success: true, message: ADMIN_LOCKERS_MATRIX_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Bulk generates consecutive lockers (max 1000 per request) skipping existing active or soft-deleted codes. */
  async bulkCreateLockers(libraryId: string | undefined, rawInput: unknown, actor?: AdminLockersActorContext): Promise<ApiSuccess<AdminLockersBulkResultDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminLockersBulkCreateDto, rawInput);
    if (dto.endNumber < dto.startNumber) throw new AdminLockersMatrixValidationException('End number must be greater than or equal to start number.');
    const count = dto.endNumber - dto.startNumber + 1;
    if (count > 1000) throw new AdminLockersMatrixValidationException('Maximum 1000 lockers can be generated in a single batch.');
    const cleanPrefix = (dto.prefix ?? 'L-').trim().toUpperCase();
    const width = Math.max(2, dto.padWidth ?? 2);
    const codes = Array.from({ length: count }, (_, idx) => {
      const num = dto.startNumber + idx;
      const padded = num < Math.pow(10, width) ? String(num).padStart(width, '0') : String(num);
      return cleanPrefix ? `${cleanPrefix}${padded}` : padded;
    });
    const branchId = dto.branchId.toLowerCase();
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (!(await this.repository.branchExists(manager, validLibraryId, branchId))) throw new AdminLockersMatrixNotFoundException('Branch not found');
        if (!this.bulkWriteRepository) throw new AdminLockersMatrixTransactionFailedException();
        const result = await this.bulkWriteRepository.bulkCreateLockers(manager, validLibraryId, branchId, codes, this.quotaPolicy, dto.monthlyRentMinor ?? null);
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_LOCKERS_MATRIX_EVENTS.BULK_CREATED, resourceType: 'admin_locker_batch', resourceId: branchId, requestId,
          oldValue: null, newValue: { totalCreated: result.totalCreated, skippedCount: result.skippedCodes.length },
          payload: { libraryId: validLibraryId, branchId, totalCreated: result.totalCreated, skippedCodes: result.skippedCodes },
        });
        return { success: true, message: ADMIN_LOCKERS_MATRIX_MESSAGES.BULK_CREATED, data: result, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Bulk soft-deletes unoccupied FREE lockers in a branch range (max 1000 per batch); skips occupied/maintenance lockers. */
  async bulkDeleteLockers(libraryId: string | undefined, rawInput: unknown, actor?: AdminLockersActorContext): Promise<ApiSuccess<AdminLockersBulkDeleteResultDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminLockersBulkCreateDto, rawInput);
    if (dto.endNumber < dto.startNumber) throw new AdminLockersMatrixValidationException('End number must be greater than or equal to start number.');
    const count = dto.endNumber - dto.startNumber + 1;
    if (count > 1000) throw new AdminLockersMatrixValidationException('Maximum 1000 lockers can be deleted in a single batch.');
    const cleanPrefix = (dto.prefix ?? 'L-').trim().toUpperCase();
    const width = Math.max(2, dto.padWidth ?? 2);
    const codes = Array.from({ length: count }, (_, idx) => {
      const num = dto.startNumber + idx;
      const padded = num < Math.pow(10, width) ? String(num).padStart(width, '0') : String(num);
      return cleanPrefix ? `${cleanPrefix}${padded}` : padded;
    });
    const branchId = dto.branchId.toLowerCase();
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (!(await this.repository.branchExists(manager, validLibraryId, branchId))) throw new AdminLockersMatrixNotFoundException('Branch not found');
        if (!this.bulkWriteRepository) throw new AdminLockersMatrixTransactionFailedException();
        const result = await this.bulkWriteRepository.bulkDeleteLockers(manager, validLibraryId, branchId, codes);
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_LOCKERS_MATRIX_EVENTS.BULK_DELETED, resourceType: 'admin_locker_batch', resourceId: branchId, requestId,
          oldValue: { requestedRangeCount: codes.length }, newValue: { totalDeleted: result.totalDeleted, skippedCount: result.skippedCodes.length },
          payload: { libraryId: validLibraryId, branchId, totalDeleted: result.totalDeleted, skippedCodes: result.skippedCodes },
        });
        return { success: true, message: ADMIN_LOCKERS_MATRIX_MESSAGES.BULK_DELETED, data: result, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Updates locker status or allotment under row lock while preventing duplicate active assignments. */
  async updateLocker(libraryId: string | undefined, lockerId: string, rawInput: unknown, branchId?: string, actor?: AdminLockersActorContext): Promise<ApiSuccess<AdminLockersMatrixDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validLockerId = this.assertUuid(lockerId, 'lockerId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminLockersUpdateDto, rawInput);
    const allottedDate = this.assertCalendarDate(dto.allottedDate, 'allottedDate');
    const expiryDate = this.assertCalendarDate(dto.expiryDate, 'expiryDate');
    if (allottedDate && expiryDate && expiryDate < allottedDate) throw new AdminLockersMatrixValidationException('expiryDate must not be before allottedDate');
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validLockerId, validBranchId);
        if (!existing) throw new AdminLockersMatrixNotFoundException('Locker not found');
        if (dto.status === 'OCCUPIED' && existing.status === 'OCCUPIED') throw new AdminLockersMatrixConflictException('Locker is already occupied');
        if (dto.status === 'OCCUPIED' && existing.status === 'MAINTENANCE') {
          throw new AdminLockersMatrixConflictException('Mark locker as FREE before assigning it to a member');
        }
        if (dto.status === 'MAINTENANCE' && (existing.status === 'OCCUPIED' || existing.allotted_member_id)) {
          throw new AdminLockersMatrixConflictException('Release locker before marking it under maintenance');
        }
        let resolvedMemberId = dto.allottedMemberId?.toLowerCase();
        if (dto.status === 'FREE' && resolvedMemberId) {
          throw new AdminLockersMatrixValidationException('Cannot assign a member while setting locker status to FREE');
        }
        if (resolvedMemberId && !(await this.repository.memberExists(manager, validLibraryId, existing.branch_id, resolvedMemberId))) {
          throw new AdminLockersMatrixNotFoundException('Member not found in locker branch');
        }
        if (dto.status === 'OCCUPIED' && !resolvedMemberId && (dto.smartId?.trim() || dto.studentName?.trim())) {
          resolvedMemberId = await this.repository.findMemberByCodeOrName(manager, validLibraryId, existing.branch_id, dto.smartId?.trim(), dto.studentName?.trim());
        }
        if (dto.status === 'OCCUPIED' && !resolvedMemberId && !existing.allotted_member_id) {
          throw new AdminLockersMatrixValidationException('Active member is required when marking a locker as OCCUPIED');
        }
        if (dto.status === 'OCCUPIED' && resolvedMemberId && (await this.repository.memberHasActiveLocker(manager, validLibraryId, validLockerId, resolvedMemberId))) {
          throw new AdminLockersMatrixConflictException('Member already holds an active locker');
        }
        const updated = await this.repository.updateLocker(manager, validLibraryId, validLockerId, {
          status: dto.status, allottedMemberId: resolvedMemberId, allottedByStaffId: dto.status === 'OCCUPIED' ? actorId : undefined,
          allottedByManager: dto.allottedByManager?.trim(), allottedDate, expiryDate,
          keyNumber: dto.keyNumber?.trim(), seatNumber: dto.seatNumber?.trim(), lostKeyReported: dto.lostKeyReported, lostKeyFineMinor: dto.lostKeyFineMinor,
        }, validBranchId);
        if (!updated) throw new AdminLockersMatrixConflictException('Locker could not be updated');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_LOCKERS_MATRIX_EVENTS.UPDATED, resourceType: 'admin_locker', resourceId: updated.id, requestId,
          oldValue: { status: existing.status, allottedMemberId: existing.allotted_member_id },
          newValue: { status: updated.status, allottedMemberId: updated.allottedMemberId, lostKeyReported: updated.lostKeyReported },
          payload: { libraryId: validLibraryId, branchId: updated.branchId, lockerId: updated.id, previousStatus: existing.status, status: updated.status },
        });
        return { success: true, message: ADMIN_LOCKERS_MATRIX_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Soft-deletes an unoccupied locker under FOR UPDATE lock with audit and outbox. */
  async deleteLocker(libraryId: string | undefined, lockerId: string, branchId?: string, actor?: AdminLockersActorContext): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validLockerId = this.assertUuid(lockerId, 'lockerId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validLockerId, validBranchId);
        if (!existing) throw new AdminLockersMatrixNotFoundException('Locker not found');
        if (existing.status === 'OCCUPIED' || existing.allotted_member_id) {
          throw new AdminLockersMatrixConflictException('Release locker before deleting it');
        }
        const deleted = await this.repository.softDeleteLocker(manager, validLibraryId, validLockerId, validBranchId);
        if (!deleted) throw new AdminLockersMatrixConflictException('Locker could not be deleted');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_LOCKERS_MATRIX_EVENTS.DELETED, resourceType: 'admin_locker', resourceId: validLockerId, requestId,
          oldValue: { status: existing.status, lockerCode: existing.locker_code }, newValue: { deleted: true },
          payload: { libraryId: validLibraryId, branchId: existing.branch_id, lockerId: validLockerId },
        });
        return { success: true, message: ADMIN_LOCKERS_MATRIX_MESSAGES.DELETED, data: { id: validLockerId }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Read-only active member preview (masked phone + shift) scoped to tenant/branch. */
  async previewMembers(libraryId?: string, branchId?: string, rawQuery?: string): Promise<ApiSuccess<unknown[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const q = (rawQuery ?? '').trim();
    if (!q) return { success: true, message: ADMIN_LOCKERS_MATRIX_MESSAGES.LISTED, data: [], requestId: randomUUID(), statusCode: HttpStatus.OK };
    try { return { success: true, message: ADMIN_LOCKERS_MATRIX_MESSAGES.LISTED, data: await this.repository.previewMembers(this.assertDb().manager, validLibraryId, validBranchId, q), requestId: randomUUID(), statusCode: HttpStatus.OK }; } catch (err) { this.mapPgError(err); }
  }

  /** Fetches branch override or tenant default locker pricing policy. */
  async getPolicy(libraryId?: string, branchId?: string): Promise<ApiSuccess<AdminLockerPolicyDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    try { return { success: true, message: ADMIN_LOCKERS_MATRIX_MESSAGES.POLICY_FETCHED, data: await this.repository.getPolicy(this.assertDb().manager, validLibraryId, validBranchId), requestId: randomUUID(), statusCode: HttpStatus.OK }; } catch (err) { this.mapPgError(err); }
  }

  /** Upserts locker pricing policy with verified actor, branch check, audit, and outbox. */
  async upsertPolicy(libraryId: string | undefined, rawInput: unknown, authorizedBranchId?: string, actor?: AdminLockersActorContext): Promise<ApiSuccess<AdminLockerPolicyDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminLockersUpsertPolicyDto, rawInput);
    const targetBranch = authorizedBranchId?.trim() ? this.assertUuid(authorizedBranchId, 'branchId') : (dto.branchId?.trim() ? this.assertUuid(dto.branchId, 'branchId') : null);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (targetBranch && !(await this.repository.branchExists(manager, validLibraryId, targetBranch))) throw new AdminLockersMatrixNotFoundException('Branch not found');
        const saved = await this.repository.upsertPolicy(manager, validLibraryId, {
          branchId: targetBranch, monthlyRentMinor: dto.monthlyRentMinor, securityDepositMinor: dto.securityDepositMinor,
          lostKeyFeeMinor: dto.lostKeyFeeMinor, lateFeePerDayMinor: dto.lateFeePerDayMinor, currency: dto.currency ?? ADMIN_LOCKERS_MATRIX_DEFAULT_CURRENCY,
        });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_LOCKERS_MATRIX_EVENTS.POLICY_UPDATED, resourceType: 'admin_locker_policy', resourceId: saved.id, requestId,
          oldValue: null, newValue: { monthlyRentMinor: saved.monthlyRentMinor, securityDepositMinor: saved.securityDepositMinor, currency: saved.currency },
          payload: { libraryId: validLibraryId, branchId: saved.branchId, policyId: saved.id, currency: saved.currency },
        });
        return { success: true, message: ADMIN_LOCKERS_MATRIX_MESSAGES.POLICY_SAVED, data: saved, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
