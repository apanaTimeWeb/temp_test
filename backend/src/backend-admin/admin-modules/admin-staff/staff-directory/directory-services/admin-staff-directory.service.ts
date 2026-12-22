// RESPONSIBILITY: Service orchestrating staff directory CRUD, identity resets, audit queries, locking, audit logs & outbox events.
// FLOW: controllers -> AdminStaffDirectoryService -> read/write/identity/audit repositories -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import {
  ADMIN_STAFF_DIRECTORY_DEFAULT_CURRENCY,
  ADMIN_STAFF_DIRECTORY_EVENTS,
  ADMIN_STAFF_DIRECTORY_MESSAGES,
  ADMIN_STAFF_DIRECTORY_UUID_RE,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';
import {
  generateTemporaryStaffPassword,
  hashStaffPassword,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory-password.helper.js';
import { AdminStaffDirectoryCreateDto } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-directory.dto.js';
import {
  AdminStaffDirectoryAuditQueryDto,
  AdminStaffDirectoryListQueryDto,
  AdminStaffDirectoryResetPasswordDto,
  AdminStaffDirectoryUpdateDto,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-dto/admin-staff-directory-extra.dto.js';
import {
  AdminStaffDirectoryConflictException,
  AdminStaffDirectoryDatabaseUnavailableException,
  AdminStaffDirectoryNotFoundException,
  AdminStaffDirectoryTransactionFailedException,
  AdminStaffDirectoryUnauthorizedException,
  AdminStaffDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';
import { extractStaffPgErrorCode } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-mappers/admin-staff-directory.mapper.js';
import {
  queryStaffActivity,
  queryStaffLoginHistory,
  queryStaffSessions,
  revokeStaffSessionInDb,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-audit-queries.repository.js';
import { AdminStaffDirectoryIdentityRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-identity.repository.js';
import { AdminStaffDirectoryReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-read.repository.js';
import { AdminStaffDirectoryWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-write.repository.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminStaffActivityDomain,
  AdminStaffDirectoryDomain,
  AdminStaffLoginHistoryDomain,
  AdminStaffSessionDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';
import type {
  AdminStaffDirectoryActor,
  DirectoryMutationRecordParams,
  VerifiedStaffDirectoryActor,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-types/admin-staff-directory.types.js';

@Injectable()
export class AdminStaffDirectoryService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminStaffDirectoryReadRepository,
    private readonly writeRepository: AdminStaffDirectoryWriteRepository,
    private readonly identityRepository: AdminStaffDirectoryIdentityRepository,
    @Optional() @Inject(CoreQuotaPolicyService) private readonly quotaPolicy?: CoreQuotaPolicyService,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_STAFF_DIRECTORY_UUID_RE.test(t)) throw new AdminStaffDirectoryValidationException(`Valid ${field} UUID is required`, { [field]: [`Valid ${field} UUID is required`] });
    return t;
  }

  private assertActor(actor?: AdminStaffDirectoryActor): VerifiedStaffDirectoryActor {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_STAFF_DIRECTORY_UUID_RE.test(actorId)) throw new AdminStaffDirectoryUnauthorizedException();
    return { actorId, actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }

  private assertDb(): DataSource {
    if (!this.dataSource?.isInitialized) throw new AdminStaffDirectoryDatabaseUnavailableException();
    return this.dataSource;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractStaffPgErrorCode(err);
    if (code === '23505') throw new AdminStaffDirectoryConflictException('Username or email already exists for this library');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminStaffDirectoryValidationException('Invalid database input or constraint violation');
    throw new AdminStaffDirectoryTransactionFailedException();
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown, fallback: string): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminStaffDirectoryValidationException(fallback);
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length === 0) return dto;
    const validationErrors: Record<string, string[]> = {};
    for (const err of errors) validationErrors[err.property] = Object.values(err.constraints ?? {});
    throw new AdminStaffDirectoryValidationException('Validation failed', validationErrors);
  }

  private parsePage(query?: { page?: number; limit?: number }) {
    try { return parseNumberedPage({ ...(query?.page !== undefined ? { page: query.page } : {}), ...(query?.limit !== undefined ? { limit: query.limit } : {}) }); }
    catch { throw new AdminStaffDirectoryValidationException('Invalid pagination parameters'); }
  }

  private async runTx<T>(fn: (manager: EntityManager) => Promise<T>): Promise<T> {
    try { return await this.assertDb().transaction(fn); } catch (err) { this.mapPgError(err); }
  }

  private async recordMutation(manager: EntityManager, p: DirectoryMutationRecordParams): Promise<void> {
    await this.writeRepository.writeAuditLog(manager, {
      libraryId: p.libraryId, actorId: p.actor.actorId, actorRole: p.actor.actorRole, operation: p.eventType,
      resourceType: p.resourceType, resourceId: p.resourceId, requestId: p.requestId,
      reason: p.reason, oldValue: p.oldValue ?? null, newValue: p.newValue ?? null,
    });
    await this.writeRepository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }

  /** Lists paginated staff and managers for a library and optional branch. */
  async listStaff(libraryId?: string, branchId?: string, status?: string, roleLabel?: string, query?: AdminStaffDirectoryListQueryDto): Promise<ApiSuccess<AdminStaffDirectoryDomain[]>> {
    const [validLibraryId, validBranchId] = [this.assertUuid(libraryId, 'libraryId'), branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined];
    const { page, limit, offset } = this.parsePage(query);
    try {
      const { items, total } = await this.readRepository.listStaff(this.assertDb().manager, validLibraryId, validBranchId, status?.trim() || undefined, roleLabel?.trim() || undefined, limit, offset);
      return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, page, limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  /** Retrieves a single staff member scoped to library and optional branch. */
  async getStaffById(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    try {
      const item = await this.readRepository.getById(this.assertDb().manager, validLibraryId, validId, validBranchId);
      return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.RETRIEVED, data: item, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  /** Creates a staff profile (and optional platform user login) atomically with audit log and outbox event. */
  async createStaff(libraryId: string | undefined, rawInput: unknown, actor?: AdminStaffDirectoryActor): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const dto = this.validateDto(AdminStaffDirectoryCreateDto, rawInput, 'Invalid staff payload');
    const [name, username, phone, email] = [dto.name.trim(), dto.username.trim(), dto.phone.trim(), dto.email.trim().toLowerCase()];
    if (!name || !username || !phone) throw new AdminStaffDirectoryValidationException('name, username, and phone cannot be blank');
    const [roleLabel, status, rawPassword, requestId] = [dto.roleLabel?.trim() || 'Manager', dto.status ?? 'ACTIVE', dto.password?.trim(), randomUUID()];
    return this.runTx(async (manager) => {
      const branchId = dto.branchId.toLowerCase();
      const branchName = await this.readRepository.findBranchName(manager, validLibraryId, branchId);
      if (branchName === undefined) throw new AdminStaffDirectoryValidationException('Referenced branchId does not exist for this library');
      if (this.quotaPolicy) await this.quotaPolicy.assertCanCreate({ executor: manager, libraryId: validLibraryId, resource: 'STAFF', delta: 1 });
      if (await this.readRepository.hasDuplicateStaff(manager, validLibraryId, username, email)) {
        throw new AdminStaffDirectoryConflictException('Username or email already exists for this library');
      }
      const masterUserId = rawPassword
        ? await this.identityRepository.provisionMasterUser(manager, { libraryId: validLibraryId, name, email, username, phone, status, passwordHash: hashStaffPassword(rawPassword) })
        : (dto.masterUserId?.toLowerCase() ?? null);
      const staff = await this.writeRepository.createStaff(manager, {
        libraryId: validLibraryId, branchId, masterUserId, branchManagerAssignmentId: dto.branchManagerAssignmentId?.toLowerCase() ?? null,
        staffCode: dto.staffCode?.trim() ?? null, name, username, email, phone, roleLabel, status,
        baseSalaryMinor: dto.baseSalaryMinor ?? '0', currency: dto.currency ?? ADMIN_STAFF_DIRECTORY_DEFAULT_CURRENCY, bankDetails: dto.bankDetails ?? null,
      }, branchName);
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_DIRECTORY_EVENTS.CREATED, resourceType: 'STAFF',
        resourceId: staff.id, requestId, reason: `Created staff profile ${staff.name} (${staff.roleLabel})`,
        newValue: { status: staff.status, roleLabel: staff.roleLabel, branchId: staff.branchId },
        payload: { libraryId: validLibraryId, branchId, staffId: staff.id, actorId: verifiedActor.actorId, requestId },
      });
      return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.CREATED, data: staff, requestId, statusCode: HttpStatus.CREATED };
    });
  }

  /** Updates a staff profile under FOR UPDATE lock atomically with audit log and outbox event. */
  async updateStaff(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminStaffDirectoryActor): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const verifiedActor = this.assertActor(actor);
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const dto = this.validateDto(AdminStaffDirectoryUpdateDto, rawInput, 'Invalid staff update payload');
    if (dto.name !== undefined && dto.name.trim().length === 0) throw new AdminStaffDirectoryValidationException('name cannot be blank');
    const requestId = randomUUID();
    return this.runTx(async (manager) => {
      const existing = await this.readRepository.findStaffForUpdate(manager, validLibraryId, validId, validBranchId);
      if (!existing) throw new AdminStaffDirectoryNotFoundException();
      const targetBranchId = dto.branchId?.toLowerCase();
      if (targetBranchId && (await this.readRepository.findBranchName(manager, validLibraryId, targetBranchId)) === undefined) {
        throw new AdminStaffDirectoryValidationException('Referenced branchId does not exist for this library');
      }
      const updated = await this.writeRepository.updateStaff(manager, validLibraryId, validId, {
        branchId: targetBranchId, name: dto.name?.trim(), phone: dto.phone?.trim(), roleLabel: dto.roleLabel?.trim(),
        status: dto.status, baseSalaryMinor: dto.baseSalaryMinor, bankDetails: dto.bankDetails,
      }, validBranchId);
      const eventType = dto.status && dto.status !== existing.status ? ADMIN_STAFF_DIRECTORY_EVENTS.STATUS_CHANGED : ADMIN_STAFF_DIRECTORY_EVENTS.UPDATED;
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType, resourceType: 'STAFF',
        resourceId: updated.id, requestId, reason: `Updated staff profile ${updated.name} (status=${updated.status})`,
        oldValue: { status: existing.status, branchId: existing.branch_id }, newValue: { status: updated.status, branchId: updated.branchId },
        payload: { libraryId: validLibraryId, branchId: updated.branchId, staffId: updated.id, actorId: verifiedActor.actorId, requestId },
      });
      return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
    });
  }

  /** Deactivates and soft-deletes a staff profile under FOR UPDATE lock atomically with audit log and outbox event. */
  async deleteStaff(libraryId: string | undefined, id: string, branchId?: string, actor?: AdminStaffDirectoryActor): Promise<ApiSuccess<{ id: string }>> {
    const verifiedActor = this.assertActor(actor);
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const requestId = randomUUID();
    return this.runTx(async (manager) => {
      const existing = await this.readRepository.findStaffForUpdate(manager, validLibraryId, validId, validBranchId);
      if (!existing) throw new AdminStaffDirectoryNotFoundException();
      const deleted = await this.writeRepository.softDeleteStaff(manager, validLibraryId, validId, validBranchId);
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_DIRECTORY_EVENTS.DELETED, resourceType: 'STAFF',
        resourceId: deleted.id, requestId, reason: `Deactivated and soft-deleted staff profile ${deleted.id}`,
        oldValue: { status: existing.status }, newValue: { deleted: true },
        payload: { libraryId: validLibraryId, branchId: existing.branch_id, staffId: deleted.id, actorId: verifiedActor.actorId, requestId },
      });
      return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.DELETED, data: deleted, requestId, statusCode: HttpStatus.OK };
    });
  }

  /** Resets a staff member password (never logging plaintext password) atomically with audit log and outbox event. */
  async resetPassword(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminStaffDirectoryActor): Promise<ApiSuccess<{ staffId: string; name: string; username: string; email: string; temporaryPassword: string; mustChangePassword: boolean }>> {
    const verifiedActor = this.assertActor(actor);
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const dto = this.validateDto(AdminStaffDirectoryResetPasswordDto, rawInput && typeof rawInput === 'object' ? rawInput : {}, 'Invalid password reset payload');
    const mode = dto.mode ?? (dto.password?.trim() ? 'manual' : 'auto');
    const plainPassword = mode === 'manual' ? (dto.password?.trim() ?? '') : generateTemporaryStaffPassword();
    if (plainPassword.length < 8 || plainPassword.length > 128) throw new AdminStaffDirectoryValidationException('Password must be between 8 and 128 characters');
    const [requirePasswordChange, passwordHash, requestId] = [dto.requirePasswordChange ?? true, hashStaffPassword(plainPassword), randomUUID()];
    return this.runTx(async (manager) => {
      const res = await this.identityRepository.resetStaffPassword(manager, { libraryId: validLibraryId, id: validId, branchId: validBranchId, passwordHash, requirePasswordChange });
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_DIRECTORY_EVENTS.PASSWORD_RESET, resourceType: 'STAFF',
        resourceId: res.staffId, requestId, reason: `Issued ${mode} password reset for staff ${res.name} (requireChange=${String(requirePasswordChange)})`,
        newValue: { mustChangePassword: requirePasswordChange, mode },
        payload: { libraryId: validLibraryId, staffId: res.staffId, masterUserId: res.masterUserId, mode, mustChangePassword: requirePasswordChange, actorId: verifiedActor.actorId, requestId },
      });
      return {
        success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.PASSWORD_RESET, requestId, statusCode: HttpStatus.OK,
        data: { staffId: res.staffId, name: res.name, username: res.username, email: res.email, temporaryPassword: plainPassword, mustChangePassword: requirePasswordChange },
      };
    });
  }

  /** Revokes one active staff session with targeted cache invalidation, audit log, and outbox event. */
  async revokeSession(libraryId: string | undefined, sessionId: string, branchId?: string, actor?: AdminStaffDirectoryActor): Promise<ApiSuccess<{ id: string }>> {
    const verifiedActor = this.assertActor(actor);
    const [validLibraryId, validSessionId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(sessionId, 'sessionId')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const requestId = randomUUID();
    const revoked = await this.runTx(async (manager) => {
      const res = await revokeStaffSessionInDb(manager, validLibraryId, validSessionId, validBranchId);
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_DIRECTORY_EVENTS.SESSION_REVOKED, resourceType: 'STAFF_SESSION',
        resourceId: res.id, requestId, reason: `Revoked active staff session ${res.id}`,
        newValue: { revoked: true }, payload: { libraryId: validLibraryId, sessionId: res.id, actorId: verifiedActor.actorId, requestId },
      });
      return res;
    });
    await this.identityRepository.invalidateRevokedSession(revoked.userId, revoked.id);
    return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.SESSION_REVOKED, data: { id: revoked.id }, requestId, statusCode: HttpStatus.OK };
  }

  private async runAuditList<T>(
    libraryId: string | undefined, branchId: string | undefined, query: AdminStaffDirectoryAuditQueryDto | undefined, message: string,
    fetcher: (manager: EntityManager, lib: string, branch: string | undefined, staff: string | undefined, limit: number, offset: number) => Promise<{ items: T[]; total: number }>,
  ): Promise<ApiSuccess<T[]>> {
    const [validLibraryId, validBranchId] = [this.assertUuid(libraryId, 'libraryId'), branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined];
    const validStaffId = query?.staffId?.trim() ? this.assertUuid(query.staffId, 'staffId') : undefined;
    const { page, limit, offset } = this.parsePage(query);
    try {
      const { items, total } = await fetcher(this.assertDb().manager, validLibraryId, validBranchId, validStaffId, limit, offset);
      return { success: true, message, data: items, meta: buildPaginationMeta(total, page, limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  listSessions(libraryId?: string, branchId?: string, query?: AdminStaffDirectoryAuditQueryDto): Promise<ApiSuccess<AdminStaffSessionDomain[]>> {
    return this.runAuditList(libraryId, branchId, query, ADMIN_STAFF_DIRECTORY_MESSAGES.SESSIONS_LISTED, queryStaffSessions);
  }

  listLoginHistory(libraryId?: string, branchId?: string, query?: AdminStaffDirectoryAuditQueryDto): Promise<ApiSuccess<AdminStaffLoginHistoryDomain[]>> {
    return this.runAuditList(libraryId, branchId, query, ADMIN_STAFF_DIRECTORY_MESSAGES.LOGIN_HISTORY_LISTED, queryStaffLoginHistory);
  }

  listActivity(libraryId?: string, branchId?: string, query?: AdminStaffDirectoryAuditQueryDto): Promise<ApiSuccess<AdminStaffActivityDomain[]>> {
    return this.runAuditList(libraryId, branchId, query, ADMIN_STAFF_DIRECTORY_MESSAGES.ACTIVITY_LISTED, queryStaffActivity);
  }
}
