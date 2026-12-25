// RESPONSIBILITY: Facade repository delegating read and write concerns for public.admin_notifications.
// FLOW: AdminCommunicationNotificationCenterService -> repository facade -> read/write modules

import { Injectable } from '@nestjs/common';

import {
  checkNotificationBranchOwnership,
  getAdminNotificationByIdForUpdate,
  listAdminNotifications,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center-read.repository.js';
import {
  dismissAdminNotificationRow,
  insertAdminNotification,
  insertNotificationAuditLog,
  insertNotificationOutboxEvent,
  markAdminNotificationReadRow,
  markAdminNotificationUnreadRow,
  markAllAdminNotificationsReadRows,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-repositories/admin-communication-notification-center-write.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationNotificationDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';
import type {
  AdminNotificationAuditLogInput,
  AdminNotificationCreateInput,
  AdminNotificationListFilter,
  AdminNotificationOutboxEventInput,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-types/admin-communication-notification-center.types.js';

/** [Scope: TENANT_DB] Thin injectable repository facade for communication-notification-center. */
@Injectable()
export class AdminCommunicationNotificationCenterRepository {
  listNotifications(manager: EntityManager, filter: AdminNotificationListFilter): Promise<{ items: AdminCommunicationNotificationDomain[]; total: number; unreadCount: number; totalAlerts: number; highPriorityCount: number; byCategory?: Record<string, number> }> {
    return listAdminNotifications(manager, filter);
  }

  getByIdForUpdate(manager: EntityManager, libraryId: string, id: string, branchId?: string, userId?: string): Promise<AdminCommunicationNotificationDomain | null> {
    return getAdminNotificationByIdForUpdate(manager, libraryId, id, branchId, userId);
  }

  branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return checkNotificationBranchOwnership(manager, libraryId, branchId);
  }

  createNotification(manager: EntityManager, input: AdminNotificationCreateInput): Promise<AdminCommunicationNotificationDomain> {
    return insertAdminNotification(manager, input);
  }

  markRead(manager: EntityManager, libraryId: string, id: string, userId: string, branchId?: string): Promise<AdminCommunicationNotificationDomain | null> {
    return markAdminNotificationReadRow(manager, libraryId, id, userId, branchId);
  }

  markUnread(manager: EntityManager, libraryId: string, id: string, userId: string, branchId?: string): Promise<AdminCommunicationNotificationDomain | null> {
    return markAdminNotificationUnreadRow(manager, libraryId, id, userId, branchId);
  }

  markAllRead(manager: EntityManager, libraryId: string, userId: string, branchId?: string): Promise<{ updatedCount: number }> {
    return markAllAdminNotificationsReadRows(manager, libraryId, userId, branchId);
  }

  dismissNotification(manager: EntityManager, libraryId: string, id: string, userId: string, branchId?: string): Promise<{ deleted: true; id: string } | null> {
    return dismissAdminNotificationRow(manager, libraryId, id, userId, branchId);
  }

  insertAuditLog(manager: EntityManager, input: AdminNotificationAuditLogInput): Promise<void> {
    return insertNotificationAuditLog(manager, input);
  }

  insertOutboxEvent(manager: EntityManager, input: AdminNotificationOutboxEventInput): Promise<void> {
    return insertNotificationOutboxEvent(manager, input);
  }
}
