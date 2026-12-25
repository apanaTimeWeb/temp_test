// RESPONSIBILITY: Service orchestrating member blacklist creation, ban revocation, member sync, audit, and outbox.
// FLOW: controllers -> AdminMembersBlacklistService -> AdminMembersBlacklistRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { ADMIN_MEMBERS_BLACKLIST_EVENTS, ADMIN_MEMBERS_BLACKLIST_MESSAGES, BLACKLIST_UUID_RE } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-constants/admin-members-blacklist.constants.js';
import { AdminMembersBlacklistCreateDto, AdminMembersBlacklistRevokeDto } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-dto/admin-members-blacklist.dto.js';
import {
  AdminMembersBlacklistConflictException,
  AdminMembersBlacklistDatabaseUnavailableException,
  AdminMembersBlacklistNotFoundException,
  AdminMembersBlacklistTransactionFailedException,
  AdminMembersBlacklistUnauthorizedException,
  AdminMembersBlacklistValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-exceptions/admin-members-blacklist.exceptions.js';
import { isValidBlacklistCalendarDate } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-mappers/admin-members-blacklist.mapper.js';
import { AdminMembersBlacklistRepository } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-repositories/admin-members-blacklist.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminMembersBlacklistDomain } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-domain/admin-members-blacklist.domain.js';
import type { AdminBlacklistActorContext } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-types/admin-members-blacklist.types.js';

@Injectable()
export class AdminMembersBlacklistService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminMembersBlacklistRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !BLACKLIST_UUID_RE.test(t)) throw new AdminMembersBlacklistValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    return t;
  }

  private assertActor(actor?: AdminBlacklistActorContext): { actorId: string; actorRole: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !BLACKLIST_UUID_RE.test(actorId)) throw new AdminMembersBlacklistUnauthorizedException('Authenticated actor ID is required');
    return { actorId, actorRole: actor?.actorRole?.trim() || null };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminMembersBlacklistDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminMembersBlacklistValidationException('Invalid request payload');
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const details = errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' }));
      throw new AdminMembersBlacklistValidationException('Validation failed', details);
    }
    return dto;
  }

  private assertCalendarDate(raw: string | undefined, field: string): string | null {
    const t = raw?.trim();
    if (!t) return null;
    if (!isValidBlacklistCalendarDate(t)) throw new AdminMembersBlacklistValidationException(`Invalid ${field}; expected YYYY-MM-DD`);
    return t;
  }

  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const rec = (err && typeof err === 'object' ? err : {}) as { code?: unknown; driverError?: { code?: unknown } };
    const code = typeof rec.code === 'string' ? rec.code : typeof rec.driverError?.code === 'string' ? rec.driverError.code : '';
    if (code === '23505') throw new AdminMembersBlacklistConflictException('Duplicate blacklist record conflict');
    if (code === '22P02' || code === '23503' || code === '23514') throw new AdminMembersBlacklistValidationException('Invalid blacklist data reference or constraint');
    throw new AdminMembersBlacklistTransactionFailedException();
  }

  private async emitAuditAndOutbox(
    manager: EntityManager,
    p: { libraryId: string; actorId: string; actorRole: string | null; eventType: string; resourceId: string; requestId: string; oldValue: Record<string, unknown> | null; newValue: Record<string, unknown>; payload: Record<string, unknown> },
  ): Promise<void> {
    await this.repository.writeAuditLog(manager, { libraryId: p.libraryId, actorId: p.actorId, actorRole: p.actorRole, operation: p.eventType, resourceId: p.resourceId, requestId: p.requestId, oldValue: p.oldValue, newValue: p.newValue });
    await this.repository.writeOutboxEvent(manager, {
      eventType: p.eventType,
      aggregateId: p.resourceId,
      libraryId: p.libraryId,
      branchId: typeof p.payload.branchId === 'string' ? p.payload.branchId : null,
      actorId: p.actorId,
      requestId: p.requestId,
      payload: p.payload,
    });
  }

  /** Lists tenant-scoped blacklist entries with escaped search and deterministic sorting. */
  async listEntries(libraryId?: string, branchId?: string, status?: string, page?: number, limit?: number, search?: string): Promise<ApiSuccess<AdminMembersBlacklistDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listByLibraryId(ds.manager, {
        libraryId: validLibraryId, branchId: validBranchId, status: status?.trim() || undefined, page: safePage, limit: safeLimit, search: search?.trim() || undefined,
      });
      return { success: true, message: ADMIN_MEMBERS_BLACKLIST_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Creates a blacklist entry with normalized enums, verified actor, member blocking, audit, and outbox. */
  async createEntry(libraryId: string | undefined, rawInput: unknown, actor?: AdminBlacklistActorContext): Promise<ApiSuccess<AdminMembersBlacklistDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = this.validateDto(AdminMembersBlacklistCreateDto, rawInput);
    const branchId = dto.branchId?.toLowerCase() ?? null;
    const banValidUntil = this.assertCalendarDate(dto.banValidUntil, 'banValidUntil');
    const incidentDate = this.assertCalendarDate(dto.incidentDate, 'incidentDate');
    const category = dto.category === 'DISCIPLINE' ? 'INDISCIPLINE_MISCONDUCT' : (dto.category ?? 'OTHER');
    const banDuration = dto.banDuration === 'TEMPORARY' ? 'TEMPORARY_30_DAYS' : (dto.banDuration ?? 'PERMANENT');
    const banScope = dto.banScope ?? 'BRANCH_SPECIFIC';
    if (banScope === 'BRANCH_SPECIFIC' && !branchId) {
      throw new AdminMembersBlacklistValidationException('branchId is required for BRANCH_SPECIFIC bans');
    }
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        if (branchId && !(await this.repository.branchExists(manager, validLibraryId, branchId))) throw new AdminMembersBlacklistNotFoundException('Branch not found');
        let resolvedMemberId = dto.memberId?.toLowerCase() ?? null;
        if (resolvedMemberId && !(await this.repository.memberExists(manager, validLibraryId, resolvedMemberId, banScope === 'BRANCH_SPECIFIC' ? branchId : null))) {
          throw new AdminMembersBlacklistNotFoundException('Member not found');
        }
        if (!resolvedMemberId) {
          const digits = dto.phone.replace(/\D/g, '').slice(-10);
          if (digits.length >= 7) {
            resolvedMemberId = await this.repository.findMemberByPhone(manager, validLibraryId, digits, banScope === 'BRANCH_SPECIFIC' ? branchId : null);
          }
        }
        const actorRows = (await manager.query(
          `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), ''), 'Administrator') AS display_name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
          [actorId],
        )) as Array<{ display_name?: string }>;
        const actorDisplayName = String(actorRows[0]?.display_name ?? '').trim() || 'Administrator';
        let prevMemberSnapshot: Record<string, unknown> | null = null;
        if (resolvedMemberId) {
          const prevMemberRows = (await manager.query(
            `SELECT status::text AS status, seat_id::text AS seat_id, locker_id::text AS locker_id FROM public.admin_members WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
            [validLibraryId, resolvedMemberId],
          )) as Array<{ status?: string | null; seat_id?: string | null; locker_id?: string | null }>;
          if (prevMemberRows[0]) {
            prevMemberSnapshot = {
              memberId: resolvedMemberId,
              status: prevMemberRows[0].status ?? null,
              seatId: prevMemberRows[0].seat_id ?? null,
              lockerId: prevMemberRows[0].locker_id ?? null,
            };
          }
        }
        const created = await this.repository.createBlacklistEntry(manager, {
          libraryId: validLibraryId, memberId: resolvedMemberId, branchId,
          studentName: dto.studentName.trim(), phone: dto.phone.replace(/\s+/g, ''), reason: dto.reason.trim(),
          category, banScope, banDuration, blacklistedBy: actorDisplayName,
          previousSeat: dto.previousSeat?.trim() ?? null, banValidUntil, incidentDate,
          incidentLocation: dto.incidentLocation?.trim() ?? null, firRefNo: dto.firRefNo?.trim() ?? null,
          revokedSeat: dto.revokedSeat ?? false, revokedLocker: dto.revokedLocker ?? false,
          blockedBiometric: dto.blockedBiometric ?? true, confiscatedDeposit: dto.confiscatedDeposit ?? false,
          incidentNotes: dto.incidentNotes?.trim() ?? null,
        });
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_BLACKLIST_EVENTS.CREATED, resourceId: created.id, requestId,
          oldValue: prevMemberSnapshot, newValue: { status: created.status, category: created.category, banScope: created.banScope, memberId: created.memberId, banValidUntil: created.banValidUntil, incidentDate: created.incidentDate },
          payload: { libraryId: validLibraryId, branchId: created.branchId, memberId: created.memberId, status: created.status, banScope: created.banScope },
        });
        return { success: true, message: ADMIN_MEMBERS_BLACKLIST_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Revokes an active blacklist ban under row lock, restores member if clear, and writes audit+outbox. */
  async revokeEntry(libraryId: string | undefined, entryId: string, branchId?: string, rawInput?: unknown, actor?: AdminBlacklistActorContext): Promise<ApiSuccess<AdminMembersBlacklistDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(entryId, 'entryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { actorId, actorRole } = this.assertActor(actor);
    const dto = rawInput && typeof rawInput === 'object' ? this.validateDto(AdminMembersBlacklistRevokeDto, rawInput) : undefined;
    const requestId = randomUUID();
    const ds = this.assertDb();
    try {
      return await ds.transaction(async (manager) => {
        const existing = await this.repository.findForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!existing) throw new AdminMembersBlacklistNotFoundException('Blacklist entry not found');
        if (existing.status === 'REVOKED') throw new AdminMembersBlacklistConflictException('Blacklist entry has already been revoked');
        const pardonActorRows = (await manager.query(
          `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), ''), 'Administrator') AS display_name FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
          [actorId],
        )) as Array<{ display_name?: string }>;
        const pardonActorName = String(pardonActorRows[0]?.display_name ?? '').trim() || 'Administrator';
        const updated = await this.repository.revokeBlacklistEntry(manager, validLibraryId, validId, {
          pardonReason: dto?.pardonReason?.trim() || 'Administrative pardon',
          pardonedBy: pardonActorName,
        }, validBranchId);
        if (!updated) throw new AdminMembersBlacklistConflictException('Blacklist entry could not be revoked');
        await this.emitAuditAndOutbox(manager, {
          libraryId: validLibraryId, actorId, actorRole, eventType: ADMIN_MEMBERS_BLACKLIST_EVENTS.REVOKED, resourceId: updated.id, requestId,
          oldValue: { status: existing.status, pardonReason: existing.pardon_reason ?? null, pardonedBy: existing.pardoned_by ?? null, pardonDate: existing.pardon_date ?? null, memberId: existing.member_id ?? null },
          newValue: { status: updated.status, pardonReason: updated.pardonReason, pardonedBy: updated.pardonedBy, pardonDate: updated.pardonDate, memberId: updated.memberId },
          payload: { libraryId: validLibraryId, branchId: updated.branchId, memberId: updated.memberId, previousStatus: existing.status, status: updated.status },
        });
        return { success: true, message: ADMIN_MEMBERS_BLACKLIST_MESSAGES.REVOKED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
