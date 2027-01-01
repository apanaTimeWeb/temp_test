// RESPONSIBILITY: Service orchestrating member directory CRUD, options, ledger, waivers, audit, and outbox.
// FLOW: controllers -> AdminMembersDirectoryService -> AdminMembersDirectoryRepository

import { randomUUID } from 'node:crypto';
import { HttpException, HttpStatus, Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { ADMIN_MEMBERS_DIRECTORY_DEFAULT_CURRENCY, ADMIN_MEMBERS_DIRECTORY_EVENTS, ADMIN_MEMBERS_DIRECTORY_MESSAGES, MEMBER_UUID_RE } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';
import { AdminMembersDirectoryCreateDto, AdminMembersDirectoryGrantWaiverDto, AdminMembersDirectoryUpdateDto } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-dto/admin-members-directory.dto.js';
import { AdminMembersDirectoryConflictException, AdminMembersDirectoryDatabaseUnavailableException, AdminMembersDirectoryNotFoundException, AdminMembersDirectoryTransactionFailedException, AdminMembersDirectoryUnauthorizedException, AdminMembersDirectoryValidationException } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions.js';
import { formatMemberDateOnly, isValidMemberCalendarDate } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-mappers/admin-members-directory.mapper.js';
import { AdminMembersDirectoryRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminMembersDirectoryDomain, AdminMemberLedgerDomain, AdminMemberWaiverDomain } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';
import type { AdminMemberActorContext, MemberOptionsResult } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types.js';

@Injectable()
export class AdminMembersDirectoryService {
  private readonly logger = new Logger(AdminMembersDirectoryService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminMembersDirectoryRepository,
    @Inject(CoreQuotaPolicyService) private readonly quotaPolicy: CoreQuotaPolicyService,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !MEMBER_UUID_RE.test(t)) throw new AdminMembersDirectoryValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    return t;
  }

  private assertActor(actor?: AdminMemberActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !MEMBER_UUID_RE.test(actorId)) throw new AdminMembersDirectoryUnauthorizedException('Authenticated actor ID is required');
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminMembersDirectoryDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersDirectoryValidationException('Invalid request payload');
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminMembersDirectoryValidationException('Validation failed', errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })));
    }
    return dto;
  }

  private assertCalendarDate(raw: string | undefined, field: string): string {
    const t = raw?.trim();
    if (!t || !isValidMemberCalendarDate(t)) throw new AdminMembersDirectoryValidationException(`Invalid ${field}; expected YYYY-MM-DD`);
    return t;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    if (err instanceof Error && err.message === 'WAIVER_EXCEEDS_DUE_BALANCE') {
      throw new AdminMembersDirectoryValidationException('Waiver amount cannot exceed current member due balance');
    }
    const rec = (err && typeof err === 'object' ? err : {}) as { name?: unknown; code?: unknown; constraint?: unknown; driverError?: { code?: unknown; constraint?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    const errName = err instanceof Error ? err.name : typeof rec.name === 'string' ? rec.name : 'UnknownError';
    const constraint = String(rec.constraint ?? rec.driverError?.constraint ?? '').toLowerCase();
    this.logger.error(`MEMBERS_DIRECTORY_DB_ERROR name=${errName} pgCode=${code || 'none'}`);
    if (code === '23505') {
      if (constraint.includes('email')) throw new AdminMembersDirectoryConflictException('Member with this email already exists');
      if (constraint.includes('member_code')) throw new AdminMembersDirectoryConflictException('Generated member code conflicted; please retry');
      if (constraint.includes('receipt')) throw new AdminMembersDirectoryConflictException('Receipt number already exists');
      throw new AdminMembersDirectoryConflictException('Duplicate member record conflict');
    }
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminMembersDirectoryValidationException('Invalid member data reference or constraint');
    throw new AdminMembersDirectoryTransactionFailedException();
  }

  private async emitAuditAndOutbox(
    manager: EntityManager,
    p: { libraryId: string; actorId: string; actorRole: string | null; eventType: string; resourceType: string; resourceId: string; requestId: string; oldValue: Record<string, unknown> | null; newValue: Record<string, unknown>; payload: Record<string, unknown> },
  ): Promise<void> {
    await this.repository.writeAuditLog(manager, { libraryId: p.libraryId, actorId: p.actorId, actorRole: p.actorRole, operation: p.eventType, resourceType: p.resourceType, resourceId: p.resourceId, requestId: p.requestId, oldValue: p.oldValue, newValue: p.newValue });
    await this.repository.writeOutboxEvent(manager, { eventType: p.eventType, aggregateId: p.resourceId, payload: p.payload });
  }

  /** Lists tenant-scoped members with escaped search and deterministic sorting. */
  async listMembers(libraryId?: string, branchId?: string, status?: string, page?: number, limit?: number, search?: string): Promise<ApiSuccess<AdminMembersDirectoryDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, { libraryId: validLibraryId, branchId: validBranchId, status: status?.trim().toUpperCase() || undefined, page: safePage, limit: safeLimit, search: search?.trim() || undefined });
      return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Fetches a single member profile scoped to tenant and optional branch. */
  async getMember(libraryId: string | undefined, memberId: string, branchId?: string): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const item = await this.repository.findById(ds.manager, validLibraryId, validMemberId, validBranchId);
      if (!item) throw new AdminMembersDirectoryNotFoundException('Member not found');
      return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.RETRIEVED, data: item, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Reads member payments, waivers, blacklist incidents, and audit activities. */
  async getMemberLedger(libraryId: string | undefined, memberId: string, branchId?: string): Promise<ApiSuccess<AdminMemberLedgerDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const ledger = await this.repository.getMemberLedger(ds.manager, validLibraryId, validMemberId, validBranchId);
      if (!ledger) throw new AdminMembersDirectoryNotFoundException('Member not found');
      return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.LEDGER_RETRIEVED, data: ledger, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Enrolls a member atomically with branch check, resource claims, ledger, audit, and outbox. */
  async createMember(libraryId: string | undefined, rawInput: unknown, actor?: AdminMemberActorContext): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersDirectoryCreateDto, rawInput);
    if (!dto.name.trim()) throw new AdminMembersDirectoryValidationException('Member name must not be blank');
    const joinDate = this.assertCalendarDate(dto.joinDate, 'joinDate');
    const expiryDate = this.assertCalendarDate(dto.expiryDate, 'expiryDate');
    if (expiryDate < joinDate) throw new AdminMembersDirectoryValidationException('expiryDate must not be before joinDate');
    const branchId = dto.branchId.toLowerCase();
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (!(await this.repository.branchExists(manager, validLibraryId, branchId))) throw new AdminMembersDirectoryNotFoundException('Branch not found');
        await this.quotaPolicy.assertCanCreate({ executor: manager, libraryId: validLibraryId, resource: 'MEMBERS', delta: 1 });
        const created = await this.repository.createMember(manager, {
          libraryId: validLibraryId, branchId, name: dto.name.trim(), email: dto.email.trim().toLowerCase(), phone: dto.phone.replace(/\s+/g, ''),
          planId: dto.planId?.toLowerCase() ?? null, shiftId: dto.shiftId?.toLowerCase() ?? null, seatId: dto.seatId?.toLowerCase() ?? null,
          lockerId: dto.lockerId?.toLowerCase() ?? null, enquiryId: dto.enquiryId?.toLowerCase() ?? null, category: dto.category?.trim() ?? null,
          department: dto.department?.trim() ?? null, joinDate, expiryDate, totalPaidMinor: dto.totalPaidMinor ?? 0, dueFeeMinor: dto.dueFeeMinor ?? 0, currency: dto.currency ?? ADMIN_MEMBERS_DIRECTORY_DEFAULT_CURRENCY,
        });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_DIRECTORY_EVENTS.CREATED, resourceType: 'admin_member', resourceId: created.id, requestId,
          oldValue: null, newValue: { memberCode: created.memberCode, status: created.status, feeStatus: created.feeStatus },
          payload: { libraryId: validLibraryId, branchId, memberId: created.id, memberCode: created.memberCode },
        });
        return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Updates a member under row lock with audit trail and outbox event. */
  async updateMember(libraryId: string | undefined, memberId: string, rawInput: unknown, branchId?: string, actor?: AdminMemberActorContext): Promise<ApiSuccess<AdminMembersDirectoryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersDirectoryUpdateDto, rawInput);
    const expiryDate = dto.expiryDate !== undefined ? this.assertCalendarDate(dto.expiryDate, 'expiryDate') : undefined;
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validMemberId, validBranchId);
        if (!existing) throw new AdminMembersDirectoryNotFoundException('Member not found');
        if (expiryDate !== undefined && existing.join_date && expiryDate < formatMemberDateOnly(existing.join_date)) {
          throw new AdminMembersDirectoryValidationException('expiryDate must not be before joinDate');
        }
        const updated = await this.repository.updateMember(manager, validLibraryId, validMemberId, {
          name: dto.name?.trim(), phone: dto.phone?.replace(/\s+/g, ''), planId: dto.planId?.toLowerCase(), shiftId: dto.shiftId?.toLowerCase(),
          seatId: dto.seatId === null ? null : dto.seatId?.toLowerCase(),
          lockerId: dto.lockerId === null ? null : dto.lockerId?.toLowerCase(), status: dto.status, feeStatus: dto.feeStatus,
          expiryDate, category: dto.category?.trim(), department: dto.department?.trim(),
          acknowledgeFeeDelta: dto.acknowledgeFeeDelta,
        }, validBranchId);
        if (!updated) throw new AdminMembersDirectoryNotFoundException('Member not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_DIRECTORY_EVENTS.UPDATED, resourceType: 'admin_member', resourceId: updated.id, requestId,
          oldValue: {
            status: existing.status,
            feeStatus: existing.fee_status,
            expiryDate: existing.expiry_date ? formatMemberDateOnly(existing.expiry_date) : null,
            planId: existing.plan_id,
            shiftId: existing.shift_id,
            seatId: existing.seat_id,
            lockerId: existing.locker_id,
          },
          newValue: {
            status: updated.status,
            feeStatus: updated.feeStatus,
            expiryDate: updated.expiryDate,
            planId: updated.planId,
            shiftId: updated.shiftId,
            seatId: updated.seatId,
            lockerId: updated.lockerId,
          },
          payload: { libraryId: validLibraryId, branchId: updated.branchId, memberId: updated.id, status: updated.status },
        });
        return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Soft-deletes a member under row lock with audit trail and outbox event. */
  async deleteMember(libraryId: string | undefined, memberId: string, branchId?: string, actor?: AdminMemberActorContext): Promise<ApiSuccess<{ deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validMemberId, validBranchId);
        if (!existing) throw new AdminMembersDirectoryNotFoundException('Member not found');
        const deleted = await this.repository.softDeleteMember(manager, validLibraryId, validMemberId, validBranchId);
        if (!deleted) throw new AdminMembersDirectoryNotFoundException('Member not found');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_DIRECTORY_EVENTS.DELETED, resourceType: 'admin_member', resourceId: validMemberId, requestId,
          oldValue: { memberCode: existing.member_code, status: existing.status }, newValue: { deleted: true },
          payload: { libraryId: validLibraryId, branchId: existing.branch_id, memberId: validMemberId },
        });
        return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.DELETED, data: { deleted: true }, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Grants a fee waiver under row lock with balanced ledger, audit, and outbox. */
  async grantWaiver(libraryId: string | undefined, memberId: string, rawInput: unknown, branchId?: string, actor?: AdminMemberActorContext): Promise<ApiSuccess<AdminMemberWaiverDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersDirectoryGrantWaiverDto, rawInput);
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const locked = await this.repository.findForUpdate(manager, validLibraryId, validMemberId, validBranchId);
        if (!locked) throw new AdminMembersDirectoryNotFoundException('Member not found');
        const created = await this.repository.grantMemberWaiver(manager, { libraryId: validLibraryId, memberId: validMemberId, branchId: validBranchId, category: dto.category, amountMinor: dto.amountMinor, reason: dto.reason.trim() }, { id: locked.id, branchId: locked.branch_id, currency: locked.currency });
        if (!created) throw new AdminMembersDirectoryNotFoundException('Member not found');
        await this.emitAuditAndOutbox(manager, { libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_DIRECTORY_EVENTS.WAIVER_GRANTED, resourceType: 'admin_member_waiver', resourceId: created.id, requestId, oldValue: { dueFeeMinor: String(locked.due_fee_minor) }, newValue: { waiverId: created.id, amountMinor: created.amountMinor, category: created.category }, payload: { libraryId: validLibraryId, branchId: locked.branch_id, memberId: locked.id, waiverId: created.id, amountMinor: created.amountMinor } });
        return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.WAIVER_GRANTED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) { this.mapPgError(err); }
  }

  /** Downloads private member avatar photo scoped to tenant and optional branch. */
  async downloadMemberPhoto(libraryId: string | undefined, memberId: string, branchId?: string): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validMemberId = this.assertUuid(memberId, 'memberId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const file = await this.repository.readMemberPhoto(ds.manager, validLibraryId, validMemberId, validBranchId);
      if (!file) throw new AdminMembersDirectoryNotFoundException('Member photo not found');
      return file;
    } catch (err) { this.mapPgError(err); }
  }
  /** Lists active plans, shifts, free seats, and free lockers (plus an edited member's assigned seat/locker) for member enrollment forms. */
  async listOptions(libraryId?: string, branchId?: string, includeMemberId?: string): Promise<ApiSuccess<MemberOptionsResult>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validIncludeMemberId = includeMemberId?.trim() ? this.assertUuid(includeMemberId, 'includeMemberId') : undefined;
    const ds = this.assertDb();
    try {
      const data = await this.repository.listOptions(ds.manager, validLibraryId, validBranchId, validIncludeMemberId);
      return { success: true, message: ADMIN_MEMBERS_DIRECTORY_MESSAGES.OPTIONS_LISTED, data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }
}
