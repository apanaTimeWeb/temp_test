// RESPONSIBILITY: Service orchestrating notification center reads, safe actionLink checks, FOR UPDATE writes, audit_logs, and outbox_events.
// FLOW: controllers -> AdminCommunicationNotificationCenterService -> DataSource | repository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync, type ValidationError } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_NOTIFICATION_CENTER_EVENTS,
  ADMIN_NOTIFICATION_CENTER_MESSAGES,
  ADMIN_NOTIFICATION_CENTER_UUID_RE,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';
import { AdminCommunicationNotificationCreateDto } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-dto/admin-communication-notification-center.dto.js';
import {
  AdminNotificationCenterConflictException,
  AdminNotificationCenterDatabaseUnavailableException,
  AdminNotificationCenterNotFoundException,
  AdminNotificationCenterTransactionFailedException,
  AdminNotificationCenterUnauthorizedException,
  AdminNotificationCenterValidationException,
  type AdminNotificationFieldError,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-exceptions/admin-communication-notification-center.exceptions.js';
import { isSafeActionLink } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-mappers/admin-communication-notification-center.mapper.js';
import { AdminNotificationPriority } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center-notification.entity.js';
import { AdminCommunicationNotificationCenterRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminCommunicationNotificationDomain,
  AdminNotificationPriorityType,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';

export interface AdminNotificationActorMeta {
  readonly actorId?: string;
  readonly actorRole?: string;
}

function flattenErrors(errors: ValidationError[], prefix = ''): AdminNotificationFieldError[] {
  const out: AdminNotificationFieldError[] = [];
  for (const err of errors) {
    const field = prefix ? `${prefix}.${err.property}` : err.property;
    if (err.constraints) {
      for (const message of Object.values(err.constraints)) out.push({ field, message });
    }
    if (err.children && err.children.length > 0) out.push(...flattenErrors(err.children, field));
  }
  return out;
}

/** Orchestrates tenant-scoped persistent in-app notification workflows. */
@Injectable()
export class AdminCommunicationNotificationCenterService {
  private readonly logger = new Logger(AdminCommunicationNotificationCenterService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminCommunicationNotificationCenterRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_NOTIFICATION_CENTER_UUID_RE.test(t)) {
      throw new AdminNotificationCenterValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    }
    return t;
  }

  private assertActor(actor?: AdminNotificationActorMeta): { actorId: string; actorRole: string } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_NOTIFICATION_CENTER_UUID_RE.test(actorId)) {
      throw new AdminNotificationCenterUnauthorizedException('Authenticated actor identity is required');
    }
    return { actorId, actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminNotificationCenterDatabaseUnavailableException();
    return this.dataSource;
  }

  private runInTx<T>(ds: DataSource, work: (m: EntityManager) => Promise<T>): Promise<T> {
    return typeof ds.transaction === 'function' ? ds.transaction(work) : work(ds.manager);
  }

  private handleDbError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const e = err as { name?: string; code?: string; driverError?: { code?: string } };
    const code = e?.code ?? e?.driverError?.code;
    const errName = typeof e?.name === 'string' && e.name ? e.name : 'UnknownError';
    this.logger.warn(`NOTIFICATION_CENTER_DB_ERROR name=${errName} pgCode=${code ?? 'none'}`);
    if (code === '23505') throw new AdminNotificationCenterConflictException('Notification conflict');
    if (code === '22P02' || code === '22001' || code === '22003' || code === '23503') {
      throw new AdminNotificationCenterValidationException('Invalid input value or reference');
    }
    throw new AdminNotificationCenterTransactionFailedException();
  }

  private async writeAuditAndOutbox(
    m: EntityManager, libraryId: string, actor: { actorId: string; actorRole: string }, op: string,
    id: string, aggId: string, requestId: string, oldVal: Record<string, unknown> | null, newVal: Record<string, unknown> | null,
    payload: Record<string, unknown>, detail: string, branchId: string | null,
  ): Promise<void> {
    await this.repository.insertAuditLog(m, { libraryId, actorId: actor.actorId, actorRole: actor.actorRole, operation: op, resourceId: id, requestId, detail, oldValue: oldVal, newValue: newVal });
    await this.repository.insertOutboxEvent(m, { eventType: op, aggregateId: aggId, libraryId, branchId, actorId: actor.actorId, requestId, payload });
  }

  async listNotifications(
    libraryId?: string, branchId?: string, category?: string, priority?: AdminNotificationPriorityType,
    unreadOnly?: string, page?: number, limit?: number, search?: string, highOnly?: string, userId?: string,
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const validUserId = userId?.trim() ? this.assertUuid(userId, 'userId') : undefined;
    const normCategory = category?.trim() && category.trim().toLowerCase() !== 'all' ? category.trim() : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total, unreadCount, totalAlerts, highPriorityCount, byCategory } = await this.repository.listNotifications(ds.manager, {
        libraryId: validLibraryId, userId: validUserId, branchId: validBranchId, category: normCategory, priority,
        unreadOnly: unreadOnly === 'true', highOnly: highOnly === 'true', page: safePage, limit: safeLimit, search: search?.trim() || undefined,
      });
      const meta = { ...buildPaginationMeta(total, safePage, safeLimit), unreadCount, totalAlerts, highPriorityCount, ...(byCategory ? { byCategory } : {}) };
      return { success: true, message: ADMIN_NOTIFICATION_CENTER_MESSAGES.LISTED, data: items, meta, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }

  async createNotification(libraryId: string | undefined, rawInput: unknown, actor?: AdminNotificationActorMeta): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const trustedActor = this.assertActor(actor);
    if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
      throw new AdminNotificationCenterValidationException('Invalid notification payload', [{ field: 'body', message: 'Expected JSON object' }]);
    }
    const dto = plainToInstance(AdminCommunicationNotificationCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminNotificationCenterValidationException('Validation failed', flattenErrors(errors));
    const title = dto.title.trim();
    const message = dto.message.trim();
    if (!title || !message) throw new AdminNotificationCenterValidationException('title and message cannot be blank');
    const actionLink = dto.actionLink?.trim() || null;
    if (actionLink && !isSafeActionLink(actionLink)) {
      throw new AdminNotificationCenterValidationException('actionLink must be an internal relative path', [{ field: 'actionLink', message: 'Unsafe URL scheme' }]);
    }
    const targetBranchId = dto.branchId?.trim().toLowerCase() || null;
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const created = await this.runInTx(ds, async (manager) => {
        if (targetBranchId && !(await this.repository.branchBelongsToLibrary(manager, validLibraryId, targetBranchId))) {
          throw new AdminNotificationCenterNotFoundException('Referenced branch does not exist for this library');
        }
        const row = await this.repository.createNotification(manager, {
          libraryId: validLibraryId, branchId: targetBranchId, title, message,
          category: dto.category?.trim() || 'GENERAL', priority: dto.priority ?? AdminNotificationPriority.MEDIUM, icon: dto.icon?.trim() || null, actionLink,
        });
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_NOTIFICATION_CENTER_EVENTS.CREATED, row.id, row.id, requestId, null,
          { branchId: row.branchId, title: row.title, category: row.category, priority: row.priority, actionLink: row.actionLink, isRead: false },
          { libraryId: validLibraryId, branchId: row.branchId, notificationId: row.id, category: row.category, priority: row.priority },
          `Created notification (${row.category})`, row.branchId);
        return row;
      });
      return { success: true, message: ADMIN_NOTIFICATION_CENTER_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) { this.handleDbError(err); }
  }

  async markRead(libraryId: string | undefined, id: string, branchId?: string, actor?: AdminNotificationActorMeta): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const updated = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validBranchId, trustedActor.actorId);
        if (!before) throw new AdminNotificationCenterNotFoundException();
        if (before.isRead) return before;
        const row = await this.repository.markRead(manager, validLibraryId, validId, trustedActor.actorId, validBranchId);
        if (!row) throw new AdminNotificationCenterNotFoundException();
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_NOTIFICATION_CENTER_EVENTS.READ, row.id, row.id, requestId,
          { isRead: before.isRead, branchId: before.branchId, title: before.title, category: before.category, priority: before.priority },
          { isRead: true, branchId: row.branchId, title: row.title, category: row.category, priority: row.priority },
          { libraryId: validLibraryId, branchId: row.branchId, notificationId: row.id, isRead: true },
          'Marked notification as read', row.branchId);
        return row;
      });
      return { success: true, message: ADMIN_NOTIFICATION_CENTER_MESSAGES.READ, data: updated, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }

  async markUnread(libraryId: string | undefined, id: string, branchId?: string, actor?: AdminNotificationActorMeta): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const updated = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validBranchId, trustedActor.actorId);
        if (!before) throw new AdminNotificationCenterNotFoundException();
        if (!before.isRead) return before;
        const row = await this.repository.markUnread(manager, validLibraryId, validId, trustedActor.actorId, validBranchId);
        if (!row) throw new AdminNotificationCenterNotFoundException();
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_NOTIFICATION_CENTER_EVENTS.UNREAD, row.id, row.id, requestId,
          { isRead: before.isRead, branchId: before.branchId, title: before.title, category: before.category, priority: before.priority },
          { isRead: false, branchId: row.branchId, title: row.title, category: row.category, priority: row.priority },
          { libraryId: validLibraryId, branchId: row.branchId, notificationId: row.id, isRead: false },
          'Marked notification as unread', row.branchId);
        return row;
      });
      return { success: true, message: ADMIN_NOTIFICATION_CENTER_MESSAGES.UNREAD, data: updated, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }

  async markAllRead(libraryId: string | undefined, branchId?: string, actor?: AdminNotificationActorMeta): Promise<ApiSuccess<{ updatedCount: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const res = await this.runInTx(ds, async (manager) => {
        const result = await this.repository.markAllRead(manager, validLibraryId, trustedActor.actorId, validBranchId);
        if (result.updatedCount > 0) {
          await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_NOTIFICATION_CENTER_EVENTS.ALL_READ,
            validBranchId ?? validLibraryId, validBranchId ?? validLibraryId, requestId,
            null, { branchId: validBranchId ?? null, updatedCount: result.updatedCount },
            { libraryId: validLibraryId, branchId: validBranchId ?? null, updatedCount: result.updatedCount },
            `Marked ${result.updatedCount} unread notifications as read`, validBranchId ?? null);
        }
        return result;
      });
      return { success: true, message: ADMIN_NOTIFICATION_CENTER_MESSAGES.ALL_READ, data: res, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }

  async dismissNotification(libraryId: string | undefined, id: string, branchId?: string, actor?: AdminNotificationActorMeta): Promise<ApiSuccess<{ deleted: true; id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const res = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validBranchId, trustedActor.actorId);
        if (!before) throw new AdminNotificationCenterNotFoundException();
        const del = await this.repository.dismissNotification(manager, validLibraryId, validId, trustedActor.actorId, validBranchId);
        if (!del) throw new AdminNotificationCenterNotFoundException();
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_NOTIFICATION_CENTER_EVENTS.DISMISSED, del.id, del.id, requestId,
          { branchId: before.branchId, title: before.title, category: before.category, priority: before.priority, actionLink: before.actionLink, isRead: before.isRead },
          { deleted: true, branchId: before.branchId },
          { libraryId: validLibraryId, branchId: before.branchId, notificationId: del.id },
          'Dismissed notification (soft delete)', before.branchId);
        return del;
      });
      return { success: true, message: ADMIN_NOTIFICATION_CENTER_MESSAGES.DISMISSED, data: res, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }
}
