// RESPONSIBILITY: Service orchestrating persistent notification center queries & read markers.
// FLOW: AdminCommunicationNotificationCenterCommandController | AdminCommunicationNotificationCenterQueryController -> AdminCommunicationNotificationCenterService -> DataSource | AdminCommunicationNotificationCenterRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import { AdminCommunicationNotificationCreateDto } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-dto/admin-communication-notification-center.dto.js';
import {
  AdminNotificationCenterDatabaseUnavailableException,
  AdminNotificationCenterTransactionFailedException,
  AdminNotificationCenterValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-exceptions/admin-communication-notification-center.exceptions.js';
import { AdminCommunicationNotificationCenterRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationNotificationDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-communication-notification-center.service implementation.
 */
@Injectable()
export class AdminCommunicationNotificationCenterService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminCommunicationNotificationCenterRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminNotificationCenterValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminNotificationCenterDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listNotifications(
    libraryId?: string,
    branchId?: string,
    category?: string,
    priority?: string,
    unreadOnly?: string,
    page?: number,
    limit?: number,
    search?: string,
    highOnly?: string,
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const normCategory = category?.trim() && category.trim().toLowerCase() !== 'all' ? category.trim() : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listNotifications(
        ds.manager,
        validLibraryId,
        validBranchId,
        normCategory,
        priority?.trim() || undefined,
        unreadOnly === 'true',
        safePage,
        safeLimit,
        search?.trim() || undefined,
        highOnly === 'true',
      );
      return {
        success: true,
        message: 'ADMIN.NOTIFICATIONS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminNotificationCenterTransactionFailedException();
    }
  }

  /**
   * @description Executes createNotification operation.
   * @returns Promise resolving to the operation result.
   */
  async createNotification(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminNotificationCenterValidationException('Invalid notification payload');
    }
    const dto = plainToInstance(AdminCommunicationNotificationCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminNotificationCenterValidationException('Validation failed');

    const title = dto.title.trim();
    const message = dto.message.trim();
    if (!title || !message) {
      throw new AdminNotificationCenterValidationException('title and message cannot be blank');
    }

    const ds = this.assertDb();
    try {
      const created = await ds.transaction(async (manager) =>
        this.repository.createNotification(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          title,
          message,
          category: dto.category?.trim() || 'GENERAL',
          priority: dto.priority ?? 'MEDIUM',
          icon: dto.icon?.trim() ?? null,
          actionLink: dto.actionLink?.trim() ?? null,
        }),
      );
      return { success: true, message: 'ADMIN.NOTIFICATION_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminNotificationCenterTransactionFailedException();
    }
  }

  /**
   * @description Executes markRead operation.
   * @returns Promise resolving to the operation result.
   */
  async markRead(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const updated = await this.repository.markRead(ds.manager, validLibraryId, validId, validBranchId);
      return { success: true, message: 'ADMIN.NOTIFICATION_MARKED_READ', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminNotificationCenterTransactionFailedException();
    }
  }

  async markAllRead(libraryId: string | undefined, branchId?: string): Promise<ApiSuccess<{ updatedCount: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const res = await this.repository.markAllRead(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: 'ADMIN.NOTIFICATIONS_ALL_READ', data: res, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminNotificationCenterTransactionFailedException();
    }
  }

  async dismissNotification(libraryId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<{ deleted: true; id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const res = await ds.transaction((manager) =>
        this.repository.dismissNotification(manager, validLibraryId, validId, validBranchId),
      );
      return { success: true, message: 'ADMIN.NOTIFICATION_DISMISSED', data: res, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminNotificationCenterTransactionFailedException();
    }
  }
}
