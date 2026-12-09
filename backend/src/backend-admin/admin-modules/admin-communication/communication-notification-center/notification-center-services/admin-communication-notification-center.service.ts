// RESPONSIBILITY: Service orchestrating persistent notification center queries & read markers.
// FLOW: Controller -> Service -> Repository
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationNotificationDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';
import { AdminCommunicationNotificationCreateDto } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-dto/admin-communication-notification-center.dto.js';
import {
  AdminNotificationCenterDatabaseUnavailableException,
  AdminNotificationCenterTransactionFailedException,
  AdminNotificationCenterValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-exceptions/admin-communication-notification-center.exceptions.js';
import { AdminCommunicationNotificationCenterRepository } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center.repository.js';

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
    gymId?: string,
    branchId?: string,
    category?: string,
    priority?: string,
    unreadOnly?: string,
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const normCategory = category?.trim() && category.trim().toLowerCase() !== 'all' ? category.trim() : undefined;
    const ds = this.assertDb();
    try {
      const items = await this.repository.listNotifications(
        ds.manager,
        validGymId,
        validBranchId,
        normCategory,
        priority?.trim() || undefined,
        unreadOnly === 'true',
      );
      return { success: true, message: 'ADMIN.NOTIFICATIONS_LISTED', data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminNotificationCenterTransactionFailedException();
    }
  }

  async createNotification(gymId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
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
      const created = await this.repository.createNotification(ds.manager, {
        gymId: validGymId,
        branchId: dto.branchId.toLowerCase(),
        title,
        message,
        category: dto.category?.trim() || 'GENERAL',
        priority: dto.priority ?? 'MEDIUM',
        icon: dto.icon?.trim() ?? null,
        actionLink: dto.actionLink?.trim() ?? null,
      });
      return { success: true, message: 'ADMIN.NOTIFICATION_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminNotificationCenterTransactionFailedException();
    }
  }

  async markRead(gymId: string | undefined, id: string, branchId?: string): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const updated = await this.repository.markRead(ds.manager, validGymId, validId, validBranchId);
      return { success: true, message: 'ADMIN.NOTIFICATION_MARKED_READ', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminNotificationCenterTransactionFailedException();
    }
  }

  async markAllRead(gymId: string | undefined, branchId?: string): Promise<ApiSuccess<{ updatedCount: number }>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const res = await this.repository.markAllRead(ds.manager, validGymId, validBranchId);
      return { success: true, message: 'ADMIN.NOTIFICATIONS_ALL_READ', data: res, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminNotificationCenterTransactionFailedException();
    }
  }
}
