// RESPONSIBILITY: Service orchestrating staff directory CRUD, identity resets, audit queries, locking, audit logs & outbox events.
// FLOW: controllers -> AdminStaffDirectoryService -> read/write/identity/audit repositories -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Inject, Injectable, Logger, Optional } from '@nestjs/common';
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
import {
  loadCorePlatformPasswordPolicy,
  validateCorePasswordComplexity,
} from '@/core/security/core-password-policy.helper.js';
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
import {
  readAdminStaffPhoto,
  saveAdminStaffPhoto,
  type UploadedStaffPhotoLike,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-photo.helper.js';
import { AdminStaffDirectoryReadRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-read.repository.js';
import { AdminStaffDirectoryWriteRepository } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-write.repository.js';
import {
  assertSafeStaffRoleLabel,
  buildStaffAuditSnapshot,
  normalizeAuditIpAddress,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-services/admin-staff-directory-audit.helper.js';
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
  private readonly logger = new Logger(AdminStaffDirectoryService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminStaffDirectoryReadRepository,
    private readonly writeRepository: AdminStaffDirectoryWriteRepository,
    private readonly identityRepository: AdminStaffDirectoryIdentityRepository,
    @Optional() @Inject(CoreQuotaPolicyService) private readonly quotaPolicy?: CoreQuotaPolicyService,
  ) { }

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_STAFF_DIRECTORY_UUID_RE.test(t)) throw new AdminStaffDirectoryValidationException(`Valid ${field} UUID is required`, { [field]: [`Valid ${field} UUID is required`] });
    return t;
  }
  private assertActor(actor?: AdminStaffDirectoryActor): VerifiedStaffDirectoryActor {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_STAFF_DIRECTORY_UUID_RE.test(actorId)) throw new AdminStaffDirectoryUnauthorizedException();
    return { actorId, actorRole: actor?.actorRole?.trim() || 'ADMIN', ipAddress: normalizeAuditIpAddress(actor?.ipAddress) };
  }
  private assertDb(): DataSource { if (!this.dataSource?.isInitialized) throw new AdminStaffDirectoryDatabaseUnavailableException(); return this.dataSource; }
  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractStaffPgErrorCode(err);
    if (code === '23505') throw new AdminStaffDirectoryConflictException('Username or email already exists for this library');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminStaffDirectoryValidationException('Invalid database input or constraint violation');
    this.logger.error(`STAFF_DIRECTORY_DB_ERROR code=${code || 'NONE'} name=${err instanceof Error ? err.name : 'UnknownError'}`);
    throw new AdminStaffDirectoryTransactionFailedException();
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown, fallback: string): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminStaffDirectoryValidationException(fallback);
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length === 0) return dto;
    throw new AdminStaffDirectoryValidationException('Validation failed', Object.fromEntries(errors.map((e) => [e.property, Object.values(e.constraints ?? {})])));
  }

  private parsePage(query?: { page?: number; limit?: number }) {
    try { return parseNumberedPage({ ...(query?.page !== undefined ? { page: query.page } : {}), ...(query?.limit !== undefined ? { limit: query.limit } : {}) }); }
    catch { throw new AdminStaffDirectoryValidationException('Invalid pagination parameters'); }
  }

  private async runTx<T>(fn: (manager: EntityManager) => Promise<T>): Promise<T> {
    try { return await this.assertDb().transaction(fn); } catch (err) { this.mapPgError(err); }
  }

  private async recordMutation(manager: EntityManager, p: DirectoryMutationRecordParams): Promise<void> {
    await this.writeRepository.writeAuditLog(manager, { libraryId: p.libraryId, actorId: p.actor.actorId, actorRole: p.actor.actorRole, operation: p.eventType, resourceType: p.resourceType, resourceId: p.resourceId, requestId: p.requestId, reason: p.reason, ipAddress: p.actor.ipAddress ?? null, oldValue: p.oldValue ?? null, newValue: p.newValue ?? null });
    await this.writeRepository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }

  private isValidCalendarDate(raw: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
    const parsed = new Date(`${raw}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === raw;
  }

  /** Lists paginated staff and managers for a library and optional branch. */
  async listStaff(libraryId?: string, branchId?: string, status?: string, roleLabel?: string, query?: AdminStaffDirectoryListQueryDto): Promise<ApiSuccess<AdminStaffDirectoryDomain[]>> {
    const [validLibraryId, validBranchId] = [this.assertUuid(libraryId, 'libraryId'), branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined];
    const { page, limit, offset } = this.parsePage(query);
    const dateFrom = query?.dateFrom?.trim() || undefined;
    const dateTo = query?.dateTo?.trim() || undefined;
    if (dateFrom && !this.isValidCalendarDate(dateFrom)) {
      throw new AdminStaffDirectoryValidationException('Invalid dateFrom; expected valid YYYY-MM-DD calendar date');
    }
    if (dateTo && !this.isValidCalendarDate(dateTo)) {
      throw new AdminStaffDirectoryValidationException('Invalid dateTo; expected valid YYYY-MM-DD calendar date');
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      throw new AdminStaffDirectoryValidationException('dateFrom must be on or before dateTo');
    }
    try {
      const { items, total } = await this.readRepository.listStaff(this.assertDb().manager, validLibraryId, validBranchId, status?.trim() || undefined, roleLabel?.trim() || undefined, limit, offset, dateFrom, dateTo);
      return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, page, limit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  /** Uploads and persists a private PNG/JPG/WEBP profile photo for a staff member with atomic audit and outbox. */
  async uploadStaffPhoto(
    libraryId: string | undefined,
    id: string,
    file: UploadedStaffPhotoLike | undefined,
    branchId?: string,
    actor?: AdminStaffDirectoryActor,
  ): Promise<ApiSuccess<{ hasPhoto: boolean; photoUrl: string; mimeType: string; sizeBytes: number }>> {
    const verifiedActor = this.assertActor(actor);
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const requestId = randomUUID();
    return this.runTx(async (manager) => {
      const result = await saveAdminStaffPhoto(manager, validLibraryId, validId, file, validBranchId);
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_DIRECTORY_EVENTS.PHOTO_UPLOADED, resourceType: 'STAFF',
        resourceId: validId, requestId, reason: `Uploaded profile photo for staff ${validId}`,
        newValue: { hasPhoto: result.hasPhoto, mimeType: result.mimeType, sizeBytes: result.sizeBytes, ...(validBranchId ? { branchId: validBranchId } : {}) },
        payload: { libraryId: validLibraryId, staffId: validId, mimeType: result.mimeType, sizeBytes: result.sizeBytes, actorId: verifiedActor.actorId, requestId },
      });
      return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.PHOTO_UPLOADED, data: result, requestId, statusCode: HttpStatus.OK };
    });
  }

  /** Streams a private staff profile photo scoped to library and optional branch. */
  async getStaffPhoto(libraryId: string | undefined, id: string, branchId?: string): Promise<{ buffer: Buffer; mimeType: string }> {
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    try {
      return await readAdminStaffPhoto(this.assertDb().manager, validLibraryId, validId, validBranchId);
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

  /** Creates a staff profile and (when requested) a platform login with a server-generated one-time temporary password. */
  async createStaff(
    libraryId: string | undefined,
    rawInput: unknown,
    actor?: AdminStaffDirectoryActor,
  ): Promise<ApiSuccess<AdminStaffDirectoryDomain & { temporaryPassword?: string; mustChangePassword?: boolean }>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const dto = this.validateDto(AdminStaffDirectoryCreateDto, rawInput, 'Invalid staff payload');
    const [name, username, phone, email] = [dto.name.trim(), dto.username.trim(), dto.phone.trim(), dto.email.trim().toLowerCase()];
    if (!name || !username || !phone) throw new AdminStaffDirectoryValidationException('name, username, and phone cannot be blank');
    const upi = dto.bankDetails?.upiId?.trim() ?? '';
    const hasBank = Boolean(dto.bankDetails?.bankName?.trim() && dto.bankDetails?.accountNoMasked?.trim() && dto.bankDetails?.ifsc?.trim());
    if (!upi && !hasBank) {
      throw new AdminStaffDirectoryValidationException('Provide either a UPI ID or complete bank details (bankName, accountNoMasked, and ifsc)');
    }
    const roleLabel = assertSafeStaffRoleLabel(dto.roleLabel ?? 'Manager');
    const [status, rawPassword, requestId] = [dto.status ?? 'ACTIVE', dto.password?.trim(), randomUUID()];
    const plainPassword = rawPassword || generateTemporaryStaffPassword();
    return this.runTx(async (manager) => {
      if (rawPassword) {
        const policy = await loadCorePlatformPasswordPolicy(manager);
        const violation = validateCorePasswordComplexity(rawPassword, policy);
        if (violation) {
          throw new AdminStaffDirectoryValidationException(violation, { password: [violation] });
        }
      }
      const branchId = dto.branchId.toLowerCase();
      const branchName = await this.readRepository.findBranchName(manager, validLibraryId, branchId);
      if (branchName === undefined) throw new AdminStaffDirectoryValidationException('Referenced branchId does not exist for this library');
      if (this.quotaPolicy) await this.quotaPolicy.assertCanCreate({ executor: manager, libraryId: validLibraryId, resource: 'STAFF', delta: 1 });
      if (await this.readRepository.hasDuplicateStaff(manager, validLibraryId, username, email)) throw new AdminStaffDirectoryConflictException('Username or email already exists for this library');
      const masterUserId = await this.identityRepository.provisionMasterUser(manager, { libraryId: validLibraryId, branchId, name, email, username, phone, status, passwordHash: hashStaffPassword(plainPassword) });
      const staff = await this.writeRepository.createStaff(manager, {
        libraryId: validLibraryId, branchId, masterUserId, branchManagerAssignmentId: dto.branchManagerAssignmentId?.toLowerCase() ?? null,
        staffCode: dto.staffCode?.trim() ?? null, name, username, email, phone, roleLabel, status,
        baseSalaryMinor: dto.baseSalaryMinor ?? '0', currency: dto.currency ?? ADMIN_STAFF_DIRECTORY_DEFAULT_CURRENCY, bankDetails: dto.bankDetails ?? null,
      }, branchName);
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_DIRECTORY_EVENTS.CREATED, resourceType: 'STAFF',
        resourceId: staff.id, requestId, reason: `Created staff profile ${staff.name} (${staff.roleLabel})`,
        newValue: { ...buildStaffAuditSnapshot(staff), mustChangePassword: !rawPassword },
        payload: { libraryId: validLibraryId, branchId, staffId: staff.id, actorId: verifiedActor.actorId, requestId },
      });
      return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.CREATED, data: { ...staff, temporaryPassword: plainPassword, mustChangePassword: !rawPassword }, requestId, statusCode: HttpStatus.CREATED };
    });
  }

  /** Updates a staff profile under FOR UPDATE lock atomically with audit log and outbox event. */
  async updateStaff(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminStaffDirectoryActor): Promise<ApiSuccess<AdminStaffDirectoryDomain>> {
    const verifiedActor = this.assertActor(actor);
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const dto = this.validateDto(AdminStaffDirectoryUpdateDto, rawInput, 'Invalid staff update payload');
    if (dto.name !== undefined && dto.name.trim().length === 0) throw new AdminStaffDirectoryValidationException('name cannot be blank');
    const safeRoleLabel = dto.roleLabel !== undefined ? assertSafeStaffRoleLabel(dto.roleLabel) : undefined;
    const requestId = randomUUID();
    const updatedResult = await this.runTx(async (manager) => {
      const existing = await this.readRepository.findStaffForUpdate(manager, validLibraryId, validId, validBranchId);
      if (!existing) throw new AdminStaffDirectoryNotFoundException();
      if (dto.expectedRevision !== undefined && Number(existing.revision ?? 0) !== dto.expectedRevision) {
        throw new AdminStaffDirectoryConflictException('Staff record was modified by another user; please refresh and retry');
      }
      const targetBranchId = dto.branchId?.toLowerCase();
      if (targetBranchId && (await this.readRepository.findBranchName(manager, validLibraryId, targetBranchId)) === undefined) throw new AdminStaffDirectoryValidationException('Referenced branchId does not exist for this library');
      const updated = await this.writeRepository.updateStaff(manager, validLibraryId, validId, { branchId: targetBranchId, name: dto.name?.trim(), phone: dto.phone?.trim(), roleLabel: safeRoleLabel, status: dto.status, baseSalaryMinor: dto.baseSalaryMinor, currency: dto.currency, bankDetails: dto.bankDetails }, validBranchId);
      const eventType = dto.status && dto.status !== existing.status ? ADMIN_STAFF_DIRECTORY_EVENTS.STATUS_CHANGED : ADMIN_STAFF_DIRECTORY_EVENTS.UPDATED;
      const oldSnapshot = buildStaffAuditSnapshot({ branchId: existing.branch_id, name: existing.name, phone: existing.phone, roleLabel: existing.role_label, status: existing.status, baseSalaryMinor: existing.base_salary_minor, currency: existing.currency, bankDetails: existing.bank_details });
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType, resourceType: 'STAFF',
        resourceId: updated.id, requestId, reason: `Updated staff profile ${updated.name} (status=${updated.status})`,
        oldValue: oldSnapshot, newValue: buildStaffAuditSnapshot(updated),
        payload: { libraryId: validLibraryId, branchId: updated.branchId, staffId: updated.id, actorId: verifiedActor.actorId, requestId },
      });
      return { updated, invalidateUserId: (dto.status !== undefined || (targetBranchId !== undefined && targetBranchId !== existing.branch_id)) ? updated.masterUserId : null };
    });
    if (updatedResult.invalidateUserId) await this.identityRepository.invalidateUser(updatedResult.invalidateUserId);
    return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.UPDATED, data: updatedResult.updated, requestId, statusCode: HttpStatus.OK };
  }

  /** Deactivates and soft-deletes a staff profile under FOR UPDATE lock atomically with audit log and outbox event. */
  async deleteStaff(libraryId: string | undefined, id: string, branchId?: string, actor?: AdminStaffDirectoryActor): Promise<ApiSuccess<{ id: string }>> {
    const verifiedActor = this.assertActor(actor);
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const requestId = randomUUID();
    const res = await this.runTx(async (manager) => {
      const existing = await this.readRepository.findStaffForUpdate(manager, validLibraryId, validId, validBranchId);
      if (!existing) throw new AdminStaffDirectoryNotFoundException();
      const deleted = await this.writeRepository.softDeleteStaff(manager, validLibraryId, validId, validBranchId);
      const oldSnapshot = buildStaffAuditSnapshot({ branchId: existing.branch_id, name: existing.name, phone: existing.phone, roleLabel: existing.role_label, status: existing.status, baseSalaryMinor: existing.base_salary_minor, currency: existing.currency, bankDetails: existing.bank_details });
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_DIRECTORY_EVENTS.DELETED, resourceType: 'STAFF',
        resourceId: deleted.id, requestId, reason: `Deactivated and soft-deleted staff profile ${deleted.id}`,
        oldValue: oldSnapshot, newValue: { deleted: true, status: 'DEACTIVATED', branchId: existing.branch_id },
        payload: { libraryId: validLibraryId, branchId: existing.branch_id, staffId: deleted.id, actorId: verifiedActor.actorId, requestId },
      });
      return deleted;
    });
    if (res.masterUserId) await this.identityRepository.invalidateUser(res.masterUserId);
    return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.DELETED, data: { id: res.id }, requestId, statusCode: HttpStatus.OK };
  }

  /** Resets a staff member password (never logging plaintext password) atomically with audit log and outbox event. */
  async resetPassword(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminStaffDirectoryActor): Promise<ApiSuccess<{ staffId: string; name: string; username: string; email: string; temporaryPassword: string; mustChangePassword: boolean }>> {
    const verifiedActor = this.assertActor(actor);
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const dto = this.validateDto(AdminStaffDirectoryResetPasswordDto, rawInput && typeof rawInput === 'object' ? rawInput : {}, 'Invalid password reset payload');
    const mode = dto.mode ?? (dto.password?.trim() ? 'manual' : 'auto');
    const plainPassword = mode === 'manual' ? (dto.password?.trim() ?? '') : generateTemporaryStaffPassword();
    if (plainPassword.length > 128) throw new AdminStaffDirectoryValidationException('Password must be 128 characters or fewer');
    const requirePasswordChange = dto.requirePasswordChange ?? true;
    const requestId = randomUUID();
    const res = await this.runTx(async (manager) => {
      if (mode === 'manual') {
        const policy = await loadCorePlatformPasswordPolicy(manager);
        const violation = validateCorePasswordComplexity(plainPassword, policy);
        if (violation) {
          throw new AdminStaffDirectoryValidationException(violation, { password: [violation] });
        }
      }
      const passwordHash = hashStaffPassword(plainPassword);
      const reset = await this.identityRepository.resetStaffPassword(manager, { libraryId: validLibraryId, id: validId, branchId: validBranchId, passwordHash, requirePasswordChange });
      await this.recordMutation(manager, {
        libraryId: validLibraryId, actor: verifiedActor, eventType: ADMIN_STAFF_DIRECTORY_EVENTS.PASSWORD_RESET, resourceType: 'STAFF',
        resourceId: reset.staffId, requestId, reason: `Issued ${mode} password reset for staff ${reset.name} (requireChange=${String(requirePasswordChange)})`,
        newValue: { mustChangePassword: requirePasswordChange, mode, staffId: reset.staffId, ...(validBranchId ? { branchId: validBranchId } : {}) },
        payload: { libraryId: validLibraryId, staffId: reset.staffId, masterUserId: reset.masterUserId, mode, mustChangePassword: requirePasswordChange, actorId: verifiedActor.actorId, requestId },
      });
      return reset;
    });
    await this.identityRepository.invalidateUser(res.masterUserId);
    return { success: true, message: ADMIN_STAFF_DIRECTORY_MESSAGES.PASSWORD_RESET, requestId, statusCode: HttpStatus.OK, data: { staffId: res.staffId, name: res.name, username: res.username, email: res.email, temporaryPassword: plainPassword, mustChangePassword: requirePasswordChange } };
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
        newValue: { revoked: true, staffId: res.staffId, branchId: res.branchId },
        payload: { libraryId: validLibraryId, sessionId: res.id, staffId: res.staffId, branchId: res.branchId, actorId: verifiedActor.actorId, requestId },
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

  listSessions(libraryId?: string, branchId?: string, query?: AdminStaffDirectoryAuditQueryDto): Promise<ApiSuccess<AdminStaffSessionDomain[]>> { return this.runAuditList(libraryId, branchId, query, ADMIN_STAFF_DIRECTORY_MESSAGES.SESSIONS_LISTED, queryStaffSessions); }
  listLoginHistory(libraryId?: string, branchId?: string, query?: AdminStaffDirectoryAuditQueryDto): Promise<ApiSuccess<AdminStaffLoginHistoryDomain[]>> { return this.runAuditList(libraryId, branchId, query, ADMIN_STAFF_DIRECTORY_MESSAGES.LOGIN_HISTORY_LISTED, queryStaffLoginHistory); }
  listActivity(libraryId?: string, branchId?: string, query?: AdminStaffDirectoryAuditQueryDto): Promise<ApiSuccess<AdminStaffActivityDomain[]>> { return this.runAuditList(libraryId, branchId, query, ADMIN_STAFF_DIRECTORY_MESSAGES.ACTIVITY_LISTED, queryStaffActivity); }
}
