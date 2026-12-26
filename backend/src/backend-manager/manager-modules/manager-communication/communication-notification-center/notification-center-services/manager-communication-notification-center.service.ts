// RESPONSIBILITY: Service orchestrating tenant/branch-scoped notification reads, writes, pagination, and audit/outbox transactions.
// FLOW: controllers -> ManagerCommunicationNotificationCenterService -> DataSource | read/write repositories

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_NOTIFICATION_CENTER_LIMITS,
  MANAGER_NOTIFICATION_CENTER_MESSAGES,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';
import { ManagerCommunicationNotificationForbiddenException } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';
import { ManagerCommunicationNotificationCenterReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center-read.repository.js';
import { ManagerCommunicationNotificationCenterRepository } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center.repository.js';
import {
  assertNonBlankText,
  assertNotificationActorUuid,
  assertNotificationDb,
  assertNotificationUuid,
  resolveRequestId,
  resolveScopedNotificationBranch,
  runNotificationOp,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-services/manager-communication-notification-center-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';
import type { CreateManagerNotificationDto } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-dto/manager-communication-notification-center.dto.js';
import type {
  ManagerNotificationActorContext,
  ManagerNotificationClearAllResult,
  ManagerNotificationDismissResult,
  ManagerNotificationMemberOption,
  ManagerNotificationQuickTemplate,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-types/manager-communication-notification-center.types.js';

@Injectable()
export class ManagerCommunicationNotificationCenterService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerCommunicationNotificationCenterRepository,
    private readonly readRepository: ManagerCommunicationNotificationCenterReadRepository,
  ) {}

  private async ensureBranchAccess(manager: EntityManager, libraryId: string, branchId?: string): Promise<void> {
    if (!branchId) return;
    const owned = await this.readRepository.branchBelongsToLibrary(manager, libraryId, branchId);
    if (!owned) {
      throw new ManagerCommunicationNotificationForbiddenException('Branch does not belong to this library');
    }
  }

  async listNotifications(
    libraryId?: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number; view?: 'inbox' | 'history' },
    actor: ManagerNotificationActorContext = {},
  ): Promise<ApiSuccess<ManagerNotificationDomain[]>> {
    const validLibraryId = assertNotificationUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedNotificationBranch(branchId, actor);
    const ds = assertNotificationDb(this.dataSource);

    return runNotificationOp(async () => {
      await this.ensureBranchAccess(ds.manager, validLibraryId, scopedBranchId);
      const res = await this.readRepository.listNotifications(ds.manager, validLibraryId, {
        branchId: scopedBranchId,
        page: pagination?.page,
        limit: pagination?.limit,
        userId: actor.actorId,
        view: pagination?.view,
      });
      return {
        success: true,
        message: MANAGER_NOTIFICATION_CENTER_MESSAGES.LISTED,
        data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolveRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async markRead(
    libraryId: string | undefined,
    id: string,
    actor: ManagerNotificationActorContext = {},
    isRead = true,
  ): Promise<ApiSuccess<ManagerNotificationDomain>> {
    const validLibraryId = assertNotificationUuid(libraryId, 'libraryId');
    const validId = assertNotificationUuid(id, 'id');
    const actorId = assertNotificationActorUuid(actor.actorId);
    const ds = assertNotificationDb(this.dataSource);

    return runNotificationOp(async () => ({
      success: true,
      message: MANAGER_NOTIFICATION_CENTER_MESSAGES.MARKED_READ,
      data: await ds.transaction((em) => this.repository.markRead(em, validLibraryId, validId, { ...actor, actorId }, isRead)),
      requestId: resolveRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }

  async clearAll(
    libraryId?: string,
    branchId?: string,
    actor: ManagerNotificationActorContext = {},
  ): Promise<ApiSuccess<ManagerNotificationClearAllResult>> {
    const validLibraryId = assertNotificationUuid(libraryId, 'libraryId');
    const actorId = assertNotificationActorUuid(actor.actorId);
    const scopedBranchId = resolveScopedNotificationBranch(branchId, actor);
    const ds = assertNotificationDb(this.dataSource);

    return runNotificationOp(async () => {
      await this.ensureBranchAccess(ds.manager, validLibraryId, scopedBranchId);
      return {
        success: true,
        message: MANAGER_NOTIFICATION_CENTER_MESSAGES.CLEARED,
        data: await ds.transaction((em) => this.repository.clearAll(em, validLibraryId, scopedBranchId, { ...actor, actorId })),
        requestId: resolveRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async sendNotification(
    libraryId: string | undefined,
    dto: CreateManagerNotificationDto,
    actor: ManagerNotificationActorContext = {},
  ): Promise<ApiSuccess<ManagerNotificationDomain>> {
    const validLibraryId = assertNotificationUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedNotificationBranch(dto.branchId, actor);
    const recipient = assertNonBlankText(dto.recipient, 'recipient', MANAGER_NOTIFICATION_CENTER_LIMITS.RECIPIENT_MAX);
    const type = assertNonBlankText(dto.type, 'type', MANAGER_NOTIFICATION_CENTER_LIMITS.TYPE_MAX);
    const message = assertNonBlankText(dto.message, 'message', MANAGER_NOTIFICATION_CENTER_LIMITS.MESSAGE_MAX);
    const targetRoles = dto.targetRoles?.length ? dto.targetRoles : (['MEMBER'] as const);
    const ds = assertNotificationDb(this.dataSource);

    return runNotificationOp(async () => {
      const data = await ds.transaction(async (em) => {
        const resolvedBranchId = await this.readRepository.resolveBranchId(em, validLibraryId, scopedBranchId);
        return this.repository.sendNotification(
          em,
          validLibraryId,
          {
            branchId: resolvedBranchId,
            recipient,
            type,
            channel: dto.channel,
            message,
            priority: dto.priority ?? 'MEDIUM',
            targetRoles,
            recipientPhone: dto.recipientPhone,
            recipientEmail: dto.recipientEmail,
            deviceToken: dto.deviceToken,
          },
          actor,
        );
      });
      return {
        success: true,
        message: MANAGER_NOTIFICATION_CENTER_MESSAGES.SENT,
        data,
        requestId: resolveRequestId(actor),
        statusCode: HttpStatus.CREATED,
      };
    });
  }

  async dismissNotification(
    libraryId: string | undefined,
    id: string,
    actor: ManagerNotificationActorContext = {},
  ): Promise<ApiSuccess<ManagerNotificationDismissResult>> {
    const validLibraryId = assertNotificationUuid(libraryId, 'libraryId');
    const validId = assertNotificationUuid(id, 'id');
    const actorId = assertNotificationActorUuid(actor.actorId);
    const ds = assertNotificationDb(this.dataSource);

    return runNotificationOp(async () => ({
      success: true,
      message: MANAGER_NOTIFICATION_CENTER_MESSAGES.DISMISSED,
      data: await ds.transaction((em) => this.repository.dismissNotification(em, validLibraryId, validId, { ...actor, actorId })),
      requestId: resolveRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }

  async listMemberOptions(
    libraryId?: string,
    branchId?: string,
    actor: ManagerNotificationActorContext = {},
    filters: { search?: string; limit?: number } = {},
  ): Promise<ApiSuccess<ManagerNotificationMemberOption[]>> {
    const validLibraryId = assertNotificationUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedNotificationBranch(branchId, actor);
    const ds = assertNotificationDb(this.dataSource);

    return runNotificationOp(async () => {
      await this.ensureBranchAccess(ds.manager, validLibraryId, scopedBranchId);
      return {
        success: true,
        message: MANAGER_NOTIFICATION_CENTER_MESSAGES.MEMBER_OPTIONS_LISTED,
        data: await this.readRepository.listMemberOptions(ds.manager, validLibraryId, {
          branchId: scopedBranchId,
          search: filters.search,
          limit: filters.limit,
        }),
        requestId: resolveRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async listQuickTemplates(
    libraryId?: string,
    actor: ManagerNotificationActorContext = {},
  ): Promise<ApiSuccess<ManagerNotificationQuickTemplate[]>> {
    const validLibraryId = assertNotificationUuid(libraryId, 'libraryId');
    const ds = assertNotificationDb(this.dataSource);

    return runNotificationOp(async () => ({
      success: true,
      message: MANAGER_NOTIFICATION_CENTER_MESSAGES.QUICK_TEMPLATES_LISTED,
      data: await this.readRepository.listQuickTemplates(ds.manager, validLibraryId),
      requestId: resolveRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }
}
