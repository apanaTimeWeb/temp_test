// RESPONSIBILITY: Service orchestrating branch notice listing, creation, updates, broadcasts, deletion, audit_logs, and outbox_events.
// FLOW: controllers -> AdminCommunicationNoticesService -> DataSource | AdminCommunicationNoticesRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync, type ValidationError } from 'class-validator';

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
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
  AdminCommunicationNoticesNotFoundException,
  AdminCommunicationNoticesTransactionFailedException,
  AdminCommunicationNoticesUnauthorizedException,
  AdminCommunicationNoticesValidationException,
  type AdminNoticeFieldError,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-exceptions/admin-communication-notices.exceptions.js';
import { isValidCalendarDate } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-mappers/admin-communication-notices.mapper.js';
import { AdminNoticePriority } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices-notice.entity.js';
import { AdminCommunicationNoticesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminCommunicationNoticeBroadcastDomain,
  AdminCommunicationNoticeDomain,
  AdminNoticePriorityType,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

export interface AdminNoticeActorMeta {
  readonly actorId?: string;
  readonly actorRole?: string;
}

const ALLOWED_CHANNELS = new Set<string>(ADMIN_NOTICE_CHANNEL_VALUES);

function flattenErrors(errors: ValidationError[], prefix = ''): AdminNoticeFieldError[] {
  const out: AdminNoticeFieldError[] = [];
  for (const err of errors) {
    const field = prefix ? `${prefix}.${err.property}` : err.property;
    if (err.constraints) {
      for (const message of Object.values(err.constraints)) out.push({ field, message });
    }
    if (err.children && err.children.length > 0) out.push(...flattenErrors(err.children, field));
  }
  return out;
}

/** Orchestrates tenant-scoped notice CRUD and async outbox broadcast dispatch. */
@Injectable()
export class AdminCommunicationNoticesService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminCommunicationNoticesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_COMMUNICATION_NOTICES_UUID_RE.test(t)) {
      throw new AdminCommunicationNoticesValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    }
    return t;
  }

  private assertActor(actor?: AdminNoticeActorMeta): { actorId: string; actorRole: string } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_COMMUNICATION_NOTICES_UUID_RE.test(actorId)) {
      throw new AdminCommunicationNoticesUnauthorizedException('Authenticated actor identity is required');
    }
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
    if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
      throw new AdminCommunicationNoticesValidationException('Invalid payload', [{ field: 'body', message: 'Expected JSON object' }]);
    }
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminCommunicationNoticesValidationException('Validation failed', flattenErrors(errors));
    return dto;
  }

  private normalizeChannels(raw?: string[]): string[] {
    if (!raw) return ['WHATSAPP'];
    const cleaned = [...new Set(raw.map((c) => c.trim().toUpperCase()).filter(Boolean))];
    for (const ch of cleaned) {
      if (!ALLOWED_CHANNELS.has(ch)) {
        throw new AdminCommunicationNoticesValidationException(`Unsupported delivery channel: ${ch}`, [{ field: 'channels', message: `Unsupported channel ${ch}` }]);
      }
    }
    return cleaned.length > 0 ? cleaned : ['WHATSAPP'];
  }

  private handleDbError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const e = err as { code?: string; driverError?: { code?: string } };
    const code = e?.code ?? e?.driverError?.code;
    if (code === '23505') throw new AdminCommunicationNoticesConflictException('Notice conflict');
    if (code === '22P02' || code === '22001' || code === '22003' || code === '23503') {
      throw new AdminCommunicationNoticesValidationException('Invalid input value or reference');
    }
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

  async createNotice(libraryId: string | undefined, rawInput: unknown, actor?: AdminNoticeActorMeta): Promise<ApiSuccess<AdminCommunicationNoticeDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const trustedActor = this.assertActor(actor);
    const dto = this.validateDto(AdminCommunicationNoticeCreateDto, rawInput);
    const title = dto.title.trim();
    const message = dto.message.trim();
    if (!title || !message) throw new AdminCommunicationNoticesValidationException('title and message cannot be blank');
    if (!isValidCalendarDate(dto.validTill)) throw new AdminCommunicationNoticesValidationException('validTill must be a valid calendar date', [{ field: 'validTill', message: 'Invalid calendar date' }]);
    const channels = this.normalizeChannels(dto.channels);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const created = await this.runInTx(ds, async (manager) => {
        if (!(await this.repository.branchBelongsToLibrary(manager, validLibraryId, dto.branchId.toLowerCase()))) {
          throw new AdminCommunicationNoticesNotFoundException('Referenced branch does not exist for this library');
        }
        const row = await this.repository.createNotice(manager, {
          libraryId: validLibraryId, branchId: dto.branchId.toLowerCase(), superadminNoticeId: dto.superadminNoticeId?.toLowerCase() ?? null,
          title, message, validTill: dto.validTill, priority: dto.priority ?? AdminNoticePriority.STANDARD, channels,
        });
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_COMMUNICATION_NOTICES_EVENTS.CREATED, row.id, requestId, null,
          { title: row.title, priority: row.priority, validTill: row.validTill, channels: row.channels },
          { libraryId: validLibraryId, branchId: row.branchId, noticeId: row.id, priority: row.priority });
        return row;
      });
      return { success: true, message: ADMIN_COMMUNICATION_NOTICES_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) { this.handleDbError(err); }
  }

  async updateNotice(libraryId: string | undefined, id: string, rawInput: unknown, scopedBranchId?: string, actor?: AdminNoticeActorMeta): Promise<ApiSuccess<AdminCommunicationNoticeDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validScopedBranch = scopedBranchId?.trim() ? this.assertUuid(scopedBranchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const dto = this.validateDto(AdminCommunicationNoticeUpdateDto, rawInput);
    const title = dto.title !== undefined ? dto.title.trim() : undefined;
    const message = dto.message !== undefined ? dto.message.trim() : undefined;
    if (title !== undefined && !title) throw new AdminCommunicationNoticesValidationException('title cannot be blank');
    if (message !== undefined && !message) throw new AdminCommunicationNoticesValidationException('message cannot be blank');
    if (dto.validTill !== undefined && !isValidCalendarDate(dto.validTill)) {
      throw new AdminCommunicationNoticesValidationException('validTill must be a valid calendar date', [{ field: 'validTill', message: 'Invalid calendar date' }]);
    }
    const channels = dto.channels !== undefined ? this.normalizeChannels(dto.channels) : undefined;
    if ([dto.branchId, title, message, dto.validTill, dto.priority, channels].every((v) => v === undefined)) {
      throw new AdminCommunicationNoticesValidationException('At least one updatable field is required', [{ field: 'body', message: 'No fields to update' }]);
    }
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const updated = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validScopedBranch);
        if (!before) throw new AdminCommunicationNoticesNotFoundException();
        if (dto.branchId && !(await this.repository.branchBelongsToLibrary(manager, validLibraryId, dto.branchId.toLowerCase()))) {
          throw new AdminCommunicationNoticesNotFoundException('Referenced branch does not exist for this library');
        }
        const row = await this.repository.updateNotice(manager, {
          libraryId: validLibraryId, id: validId, branchId: dto.branchId?.toLowerCase(),
          title, message, validTill: dto.validTill, priority: dto.priority, channels, scopedBranchId: validScopedBranch,
        });
        if (!row) throw new AdminCommunicationNoticesNotFoundException();
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_COMMUNICATION_NOTICES_EVENTS.UPDATED, row.id, requestId,
          { title: before.title, priority: before.priority, validTill: before.validTill },
          { title: row.title, priority: row.priority, validTill: row.validTill },
          { libraryId: validLibraryId, branchId: row.branchId, noticeId: row.id });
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
        const touched = await this.repository.touchForBroadcast(manager, validLibraryId, validId, validScopedBranch);
        if (!touched) throw new AdminCommunicationNoticesNotFoundException();
        const recipientCount = await this.repository.countActiveRecipients(manager, validLibraryId, validScopedBranch ?? touched.branch_id);
        const channels = Array.isArray(touched.channels) ? touched.channels : ['WHATSAPP'];
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_COMMUNICATION_NOTICES_EVENTS.BROADCASTED, touched.id, requestId,
          { title: before.title }, { recipientCount, channels },
          { libraryId: validLibraryId, branchId: touched.branch_id, noticeId: touched.id, recipientCount, channels, actorId: trustedActor.actorId });
        return {
          id: touched.id,
          title: touched.title,
          recipientCount,
          channels,
          broadcastedAt: touched.updated_at instanceof Date ? touched.updated_at.toISOString() : String(touched.updated_at),
        };
      });
      return { success: true, message: ADMIN_COMMUNICATION_NOTICES_MESSAGES.BROADCASTED, data: result, requestId, statusCode: HttpStatus.OK };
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
        const res = await this.repository.softDeleteNotice(manager, validLibraryId, validId, validBranchId);
        if (!res) throw new AdminCommunicationNoticesNotFoundException();
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_COMMUNICATION_NOTICES_EVENTS.DELETED, res.id, requestId,
          { title: before.title }, { deleted: true }, { libraryId: validLibraryId, branchId: before.branchId, noticeId: res.id });
        return res;
      });
      return { success: true, message: ADMIN_COMMUNICATION_NOTICES_MESSAGES.DELETED, data: deleted, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }
}
