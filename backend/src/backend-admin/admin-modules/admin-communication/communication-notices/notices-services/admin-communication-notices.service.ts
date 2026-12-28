// RESPONSIBILITY: Service orchestrating branch notice listing, creation, updates, broadcasts, deletion, audit_logs, and outbox_events.
// FLOW: controllers -> AdminCommunicationNoticesService -> DataSource | AdminCommunicationNoticesRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_COMMUNICATION_NOTICES_BROADCAST_COOLDOWN_SECONDS,
  ADMIN_COMMUNICATION_NOTICES_EVENTS,
  ADMIN_COMMUNICATION_NOTICES_MESSAGES,
  ADMIN_COMMUNICATION_NOTICES_UUID_RE,
  ADMIN_NOTICE_CHANNEL_VALUES,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-constants/admin-communication-notices.constants.js';
import {
  AdminCommunicationNoticeCreateDto,
  AdminCommunicationNoticeUpdateDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-dto/admin-communication-notices.dto.js';
import {
  AdminCommunicationNoticesConflictException,
  AdminCommunicationNoticesDatabaseUnavailableException,
  AdminCommunicationNoticesForbiddenException,
  AdminCommunicationNoticesNotFoundException,
  AdminCommunicationNoticesTooManyRequestsException,
  AdminCommunicationNoticesTransactionFailedException,
  AdminCommunicationNoticesUnauthorizedException,
  AdminCommunicationNoticesValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-exceptions/admin-communication-notices.exceptions.js';
import { isValidCalendarDate } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-mappers/admin-communication-notices.mapper.js';
import { AdminNoticePriority } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices-notice.entity.js';
import { AdminCommunicationNoticesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices.repository.js';
import {
  buildNoticeAuditSnapshot,
  flattenNoticeErrors,
  resolveCreateTargetBranch,
  resolveUpdateTargetBranch,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-services/admin-communication-notices-audit.helper.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminCommunicationNoticeBroadcastDomain,
  AdminCommunicationNoticeDomain,
  AdminCommunicationNoticeReadReceiptDomain,
  AdminNoticePriorityType,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

export interface AdminNoticeActorMeta {
  readonly actorId?: string;
  readonly actorRole?: string;
  readonly actorName?: string;
  readonly scopedBranchId?: string;
}

const ALLOWED_CHANNELS = new Set<string>(ADMIN_NOTICE_CHANNEL_VALUES);

/** Orchestrates tenant-scoped notice CRUD and async outbox broadcast dispatch. */
@Injectable()
export class AdminCommunicationNoticesService {
  private readonly logger = new Logger(AdminCommunicationNoticesService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminCommunicationNoticesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_COMMUNICATION_NOTICES_UUID_RE.test(t)) throw new AdminCommunicationNoticesValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    return t;
  }
  private assertActor(actor?: AdminNoticeActorMeta): { actorId: string; actorRole: string } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_COMMUNICATION_NOTICES_UUID_RE.test(actorId)) throw new AdminCommunicationNoticesUnauthorizedException('Authenticated actor identity is required');
    return { actorId, actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }
  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminCommunicationNoticesDatabaseUnavailableException();
    return this.dataSource;
  }
  private runInTx<T>(ds: DataSource, work: (m: EntityManager) => Promise<T>): Promise<T> {
    return typeof ds.transaction === 'function' ? ds.transaction(work) : work(ds.manager);
  }
  private validateDto<T extends object>(cls: new () => T, rawInput: unknown): T {
    if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) throw new AdminCommunicationNoticesValidationException('Invalid payload', [{ field: 'body', message: 'Expected JSON object' }]);
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminCommunicationNoticesValidationException('Validation failed', flattenNoticeErrors(errors));
    return dto;
  }
  private normalizeChannels(raw?: string[]): string[] {
    if (!raw) return ['IN_APP'];
    const cleaned = [...new Set(raw.map((c) => c.trim().toUpperCase()).filter(Boolean))];
    for (const ch of cleaned) {
      if (!ALLOWED_CHANNELS.has(ch)) throw new AdminCommunicationNoticesValidationException(`Unsupported delivery channel: ${ch}`, [{ field: 'channels', message: `Unsupported channel ${ch}` }]);
    }
    return cleaned.length > 0 ? cleaned : ['IN_APP'];
  }
  private async assertValidTillNotPast(m: EntityManager, libraryId: string, validTill: string, isBroadcast = false): Promise<void> {
    const today = await this.repository.getTenantBusinessDate(m, libraryId);
    if (today && validTill < today) {
      if (isBroadcast) throw new AdminCommunicationNoticesConflictException('Expired notices cannot be broadcasted');
      throw new AdminCommunicationNoticesValidationException('validTill cannot be in the past', [{ field: 'validTill', message: 'Expiry date must be today or later' }]);
    }
  }
  private handleDbError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const e = err as { code?: string; driverError?: { code?: string } };
    const code = e?.code ?? e?.driverError?.code;
    if (code === '23505') throw new AdminCommunicationNoticesConflictException('Notice conflict');
    if (code === '22P02' || code === '22001' || code === '22003' || code === '22023' || code === '23503' || code === '23514') throw new AdminCommunicationNoticesValidationException('Invalid input value or reference');
    this.logger.error(`NOTICES_DB_ERROR name=${err instanceof Error ? err.name : 'UnknownError'} pgCode=${code ?? 'none'}`);
    throw new AdminCommunicationNoticesTransactionFailedException();
  }

  private async writeAuditAndOutbox(
    m: EntityManager, libraryId: string, actor: { actorId: string; actorRole: string }, op: string,
    id: string, requestId: string, oldVal: Record<string, unknown> | null, newVal: Record<string, unknown> | null,
    payload: Record<string, unknown>,
  ): Promise<void> {
    await this.repository.insertAuditLog(m, { libraryId, actorId: actor.actorId, actorRole: actor.actorRole, operation: op, resourceId: id, requestId, oldValue: oldVal, newValue: newVal });
    await this.repository.insertOutboxEvent(m, { eventType: op, aggregateId: id, payload });
  }

  async listNotices(
    libraryId?: string, branchId?: string, priority?: AdminNoticePriorityType,
    activeOnly?: string, page = 1, limit = 20, search?: string,
  ): Promise<ApiSuccess<AdminCommunicationNoticeDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const safePage = Number.isSafeInteger(Number(page)) && Number(page) >= 1 ? Number(page) : 1;
    const safeLimit = Number.isSafeInteger(Number(limit)) ? Math.min(100, Math.max(1, Number(limit))) : 20;
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listNotices(ds.manager, {
        libraryId: validLibraryId, branchId: validBranchId, priority, activeOnly: activeOnly === 'true',
        page: safePage, limit: safeLimit, search: search?.trim() || undefined,
      });
      return { success: true, message: ADMIN_COMMUNICATION_NOTICES_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }

  async getNoticeById(libraryId: string | undefined, id: string, scopedBranchId?: string): Promise<ApiSuccess<AdminCommunicationNoticeDomain>> {
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = scopedBranchId?.trim() ? this.assertUuid(scopedBranchId, 'branchId') : undefined;
    try {
      const item = await this.repository.getById(this.assertDb().manager, validLibraryId, validId, validBranchId);
      if (!item) throw new AdminCommunicationNoticesNotFoundException();
      return { success: true, message: ADMIN_COMMUNICATION_NOTICES_MESSAGES.RETRIEVED, data: item, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }

  async createNotice(libraryId: string | undefined, rawInput: unknown, actor?: AdminNoticeActorMeta): Promise<ApiSuccess<AdminCommunicationNoticeDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const trustedActor = this.assertActor(actor);
    const dto = this.validateDto(AdminCommunicationNoticeCreateDto, rawInput);
    const [title, message] = [dto.title.trim(), dto.message.trim()];
    if (!title || !message) throw new AdminCommunicationNoticesValidationException('title and message cannot be blank');
    if (!isValidCalendarDate(dto.validTill)) throw new AdminCommunicationNoticesValidationException('validTill must be a valid calendar date', [{ field: 'validTill', message: 'Invalid calendar date' }]);
    const scopedBranchId = actor?.scopedBranchId?.trim() ? this.assertUuid(actor.scopedBranchId, 'branchId') : undefined;
    const targetBranchId = resolveCreateTargetBranch(dto.branchId, dto.audienceScope, scopedBranchId);
    const [channels, ds, requestId] = [this.normalizeChannels(dto.channels), this.assertDb(), randomUUID()];
    const createdByName = actor?.actorName?.trim().slice(0, 120) || null;
    try {
      const created = await this.runInTx(ds, async (manager) => {
        await this.assertValidTillNotPast(manager, validLibraryId, dto.validTill);
        if (targetBranchId && !(await this.repository.branchBelongsToLibrary(manager, validLibraryId, targetBranchId))) {
          throw new AdminCommunicationNoticesNotFoundException('Referenced branch does not exist for this library');
        }
        const row = await this.repository.createNotice(manager, {
          libraryId: validLibraryId, branchId: targetBranchId, superadminNoticeId: null,
          title, message, validTill: dto.validTill, priority: dto.priority ?? AdminNoticePriority.STANDARD, channels,
          createdById: trustedActor.actorId, createdByName,
          isPinned: dto.isPinned, status: dto.status, publishAt: dto.publishAt, publishedAt: dto.publishedAt,
        });
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_COMMUNICATION_NOTICES_EVENTS.CREATED, row.id, requestId, null,
          buildNoticeAuditSnapshot(row),
          { libraryId: validLibraryId, branchId: row.branchId, audienceScope: row.audienceScope, noticeId: row.id, priority: row.priority, actorId: trustedActor.actorId });
        return row;
      });
      return { success: true, message: ADMIN_COMMUNICATION_NOTICES_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) { this.handleDbError(err); }
  }

  async updateNotice(libraryId: string | undefined, id: string, rawInput: unknown, scopedBranchId?: string, actor?: AdminNoticeActorMeta): Promise<ApiSuccess<AdminCommunicationNoticeDomain>> {
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validScopedBranch = scopedBranchId?.trim() ? this.assertUuid(scopedBranchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const dto = this.validateDto(AdminCommunicationNoticeUpdateDto, rawInput);
    const title = dto.title !== undefined ? dto.title.trim() : undefined;
    const message = dto.message !== undefined ? dto.message.trim() : undefined;
    if (title !== undefined && !title) throw new AdminCommunicationNoticesValidationException('title cannot be blank');
    if (message !== undefined && !message) throw new AdminCommunicationNoticesValidationException('message cannot be blank');
    if (dto.validTill !== undefined && !isValidCalendarDate(dto.validTill)) throw new AdminCommunicationNoticesValidationException('validTill must be a valid calendar date', [{ field: 'validTill', message: 'Invalid calendar date' }]);
    const { targetBranchId, setAllBranches } = resolveUpdateTargetBranch(dto.branchId, dto.audienceScope, validScopedBranch);
    const channels = dto.channels !== undefined ? this.normalizeChannels(dto.channels) : undefined;
    if ([dto.branchId, dto.audienceScope, title, message, dto.validTill, dto.priority, channels, dto.isPinned, dto.status, dto.publishAt, dto.publishedAt].every((v) => v === undefined)) throw new AdminCommunicationNoticesValidationException('At least one updatable field is required', [{ field: 'body', message: 'No fields to update' }]);
    const [ds, requestId] = [this.assertDb(), randomUUID()];
    try {
      const updated = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validScopedBranch);
        if (!before) throw new AdminCommunicationNoticesNotFoundException();
        if (before.superadminNoticeId) throw new AdminCommunicationNoticesForbiddenException('Platform-synced notices are read-only and cannot be modified');
        if (dto.validTill !== undefined) await this.assertValidTillNotPast(manager, validLibraryId, dto.validTill);
        if (targetBranchId && targetBranchId !== before.branchId && !(await this.repository.branchBelongsToLibrary(manager, validLibraryId, targetBranchId))) {
          throw new AdminCommunicationNoticesNotFoundException('Referenced branch does not exist for this library');
        }
        const row = await this.repository.updateNotice(manager, {
          libraryId: validLibraryId, id: validId, branchId: targetBranchId, setAllBranches,
          title, message, validTill: dto.validTill, priority: dto.priority, channels,
          isPinned: dto.isPinned, status: dto.status, publishAt: dto.publishAt, publishedAt: dto.publishedAt,
          updatedById: trustedActor.actorId, scopedBranchId: validScopedBranch,
        });
        if (!row) throw new AdminCommunicationNoticesNotFoundException();
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_COMMUNICATION_NOTICES_EVENTS.UPDATED, row.id, requestId,
          buildNoticeAuditSnapshot(before), buildNoticeAuditSnapshot(row),
          { libraryId: validLibraryId, branchId: row.branchId, audienceScope: row.audienceScope, noticeId: row.id, actorId: trustedActor.actorId });
        return row;
      });
      return { success: true, message: ADMIN_COMMUNICATION_NOTICES_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }

  async broadcastNotice(libraryId: string | undefined, id: string, scopedBranchId?: string, actor?: AdminNoticeActorMeta): Promise<ApiSuccess<AdminCommunicationNoticeBroadcastDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validScopedBranch = scopedBranchId?.trim() ? this.assertUuid(scopedBranchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const result = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validScopedBranch);
        if (!before) throw new AdminCommunicationNoticesNotFoundException();
        await this.assertValidTillNotPast(manager, validLibraryId, before.validTill, true);
        const elapsed = await this.repository.getSecondsSinceLastBroadcast(manager, validLibraryId, validId, ADMIN_COMMUNICATION_NOTICES_EVENTS.BROADCASTED);
        if (elapsed !== null && elapsed >= 0 && elapsed < ADMIN_COMMUNICATION_NOTICES_BROADCAST_COOLDOWN_SECONDS) {
          throw new AdminCommunicationNoticesTooManyRequestsException(`Notice was recently broadcasted; wait ${ADMIN_COMMUNICATION_NOTICES_BROADCAST_COOLDOWN_SECONDS - elapsed}s before re-broadcasting.`);
        }
        const touched = await this.repository.touchForBroadcast(manager, validLibraryId, validId, validScopedBranch);
        if (!touched) throw new AdminCommunicationNoticesNotFoundException();
        const recipientCount = await this.repository.countActiveRecipients(manager, validLibraryId, validScopedBranch ?? touched.branch_id ?? null);
        const channels = Array.isArray(touched.channels) ? touched.channels : ['WHATSAPP'];
        // INF-02: Include notice title, message, priority, and validTill in outbox payload so async dispatchers can actually deliver content.
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_COMMUNICATION_NOTICES_EVENTS.BROADCASTED, touched.id, requestId,
          buildNoticeAuditSnapshot(before),
          { branchId: touched.branch_id, audienceScope: touched.branch_id === null ? 'ALL_BRANCHES' : 'SINGLE_BRANCH', recipientCount, channels },
          { libraryId: validLibraryId, branchId: touched.branch_id, noticeId: touched.id, title: before.title, message: before.message, priority: before.priority, validTill: before.validTill, recipientCount, channels, actorId: trustedActor.actorId });
        return { id: touched.id, title: touched.title, recipientCount, channels, broadcastedAt: touched.updated_at instanceof Date ? touched.updated_at.toISOString() : String(touched.updated_at) };
      });
      return { success: true, message: ADMIN_COMMUNICATION_NOTICES_MESSAGES.BROADCASTED, data: result, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }

  async markNoticeRead(libraryId: string | undefined, id: string, scopedBranchId?: string, actor?: AdminNoticeActorMeta): Promise<ApiSuccess<AdminCommunicationNoticeReadReceiptDomain>> {
    const [validLibraryId, validId] = [this.assertUuid(libraryId, 'libraryId'), this.assertUuid(id, 'id')];
    const validBranchId = scopedBranchId?.trim() ? this.assertUuid(scopedBranchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    try {
      const receipt = await this.runInTx(this.assertDb(), async (manager) => {
        if (!(await this.repository.getById(manager, validLibraryId, validId, validBranchId))) throw new AdminCommunicationNoticesNotFoundException();
        const saved = await this.repository.recordReadReceipt(manager, validLibraryId, validId, trustedActor.actorId);
        return { noticeId: validId, read: true as const, alreadyRead: saved.alreadyRead, readAt: saved.readAt };
      });
      return { success: true, message: ADMIN_COMMUNICATION_NOTICES_MESSAGES.READ, data: receipt, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }

  async deleteNotice(libraryId: string | undefined, id: string, branchId?: string, actor?: AdminNoticeActorMeta): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const deleted = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!before) throw new AdminCommunicationNoticesNotFoundException();
        if (before.superadminNoticeId) throw new AdminCommunicationNoticesForbiddenException('Platform-synced notices are read-only and cannot be deleted');
        const res = await this.repository.softDeleteNotice(manager, validLibraryId, validId, validBranchId);
        if (!res) throw new AdminCommunicationNoticesNotFoundException();
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_COMMUNICATION_NOTICES_EVENTS.DELETED, res.id, requestId,
          buildNoticeAuditSnapshot(before),
          { deleted: true, branchId: before.branchId },
          { libraryId: validLibraryId, branchId: before.branchId, noticeId: res.id, actorId: trustedActor.actorId });
        return res;
      });
      return { success: true, message: ADMIN_COMMUNICATION_NOTICES_MESSAGES.DELETED, data: deleted, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }
}
