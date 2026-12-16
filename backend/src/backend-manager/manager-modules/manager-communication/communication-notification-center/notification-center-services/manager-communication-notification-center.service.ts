// RESPONSIBILITY: Service orchestrating manager notification center reads, mark-read, and clear-all.
// FLOW: ManagerCommunicationNotificationCenterCommandController | ManagerCommunicationNotificationCenterQueryController -> ManagerCommunicationNotificationCenterService -> DataSource | ManagerCommunicationNotificationCenterRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerCommunicationNotificationDatabaseUnavailableException,
  ManagerCommunicationNotificationTransactionFailedException,
  ManagerCommunicationNotificationValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';
import { ManagerCommunicationNotificationCenterRepository } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';
import type { CreateManagerNotificationDto } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-dto/manager-communication-notification-center.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-communication-notification-center.service implementation.
 */
@Injectable()
export class ManagerCommunicationNotificationCenterService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerCommunicationNotificationCenterRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerCommunicationNotificationValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerCommunicationNotificationDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listNotifications(
    libraryId?: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<ApiSuccess<ManagerNotificationDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listNotifications(ds.manager, validLibraryId, validBranchId, pagination);
      return {
        success: true,
        message: 'MANAGER.NOTIFICATIONS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationNotificationTransactionFailedException();
    }
  }

  /**
   * @description Executes markRead operation.
   * @returns Promise resolving to the operation result.
   */
  async markRead(libraryId: string | undefined, id: string): Promise<ApiSuccess<ManagerNotificationDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.markRead(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.NOTIFICATION_MARKED_READ',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationNotificationTransactionFailedException();
    }
  }

  async clearAll(libraryId?: string, branchId?: string): Promise<ApiSuccess<{ cleared: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.clearAll(em, validLibraryId, validBranchId));
      return {
        success: true,
        message: 'MANAGER.NOTIFICATIONS_CLEARED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationNotificationTransactionFailedException();
    }
  }

  async sendNotification(
    libraryId: string | undefined,
    dto: CreateManagerNotificationDto,
  ): Promise<ApiSuccess<ManagerNotificationDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = dto.branchId?.trim() ? this.assertUuid(dto.branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) =>
        this.repository.sendNotification(em, validLibraryId, { ...dto, branchId: validBranchId }),
      );
      return {
        success: true,
        message: 'MANAGER.NOTIFICATION_SENT',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationNotificationTransactionFailedException();
    }
  }

  async dismissNotification(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<{ deleted: boolean; id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.dismissNotification(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.NOTIFICATION_DISMISSED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationNotificationTransactionFailedException();
    }
  }

  async listMemberOptions(
    libraryId?: string,
    branchId?: string,
  ): Promise<ApiSuccess<Array<{ id: string; memberCode: string; name: string; phone: string; seatCode: string | null; status: string }>>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await this.repository.listMemberOptions(ds.manager, validLibraryId, validBranchId);
      return {
        success: true,
        message: 'MANAGER.NOTIFICATION_MEMBER_OPTIONS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationNotificationTransactionFailedException();
    }
  }

  async listQuickTemplates(
    libraryId?: string,
  ): Promise<ApiSuccess<Array<{ id: string; templateKey: string; title: string; category: string | null; icon: string | null; body: string; dispatchMode: string }>>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listQuickTemplates(ds.manager, validLibraryId);
      return {
        success: true,
        message: 'MANAGER.NOTIFICATION_QUICK_TEMPLATES_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationNotificationTransactionFailedException();
    }
  }
}
