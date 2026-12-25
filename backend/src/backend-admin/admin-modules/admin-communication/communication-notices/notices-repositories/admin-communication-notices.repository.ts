// RESPONSIBILITY: Facade repository delegating read and write concerns for public.admin_notices.
// FLOW: AdminCommunicationNoticesService -> AdminCommunicationNoticesRepository -> read/write modules

import { Injectable } from '@nestjs/common';

import {
  checkNoticeBranchOwnership,
  countActiveBranchRecipients,
  getAdminNoticeById,
  getAdminNoticeByIdForUpdate,
  getNoticeTenantBusinessDate,
  getSecondsSinceLastNoticeBroadcast,
  listAdminNotices,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices-read.repository.js';
import {
  insertAdminNotice,
  insertNoticeAuditLog,
  insertNoticeOutboxEvent,
  recordAdminNoticeReadReceipt,
  softDeleteAdminNoticeRow,
  touchNoticeForBroadcast,
  updateAdminNoticeRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-repositories/admin-communication-notices-write.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationNoticeDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';
import type {
  AdminNoticeAuditLogInput,
  AdminNoticeBroadcastSqlRow,
  AdminNoticeCreateInput,
  AdminNoticeListFilter,
  AdminNoticeOutboxEventInput,
  AdminNoticeUpdateInput,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-types/admin-communication-notices.types.js';

/** [Scope: TENANT_DB] Thin injectable repository facade for communication-notices. */
@Injectable()
export class AdminCommunicationNoticesRepository {
  listNotices(manager: EntityManager, filter: AdminNoticeListFilter): Promise<{ items: AdminCommunicationNoticeDomain[]; total: number }> {
    return listAdminNotices(manager, filter);
  }

  getById(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminCommunicationNoticeDomain | null> {
    return getAdminNoticeById(manager, libraryId, id, branchId);
  }

  getSecondsSinceLastBroadcast(manager: EntityManager, libraryId: string, id: string, operation: string): Promise<number | null> {
    return getSecondsSinceLastNoticeBroadcast(manager, libraryId, id, operation);
  }

  getByIdForUpdate(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminCommunicationNoticeDomain | null> {
    return getAdminNoticeByIdForUpdate(manager, libraryId, id, branchId);
  }

  branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return checkNoticeBranchOwnership(manager, libraryId, branchId);
  }

  getTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    return getNoticeTenantBusinessDate(manager, libraryId);
  }

  countActiveRecipients(manager: EntityManager, libraryId: string, branchId: string | null): Promise<number> {
    return countActiveBranchRecipients(manager, libraryId, branchId);
  }

  createNotice(manager: EntityManager, input: AdminNoticeCreateInput): Promise<AdminCommunicationNoticeDomain> {
    return insertAdminNotice(manager, input);
  }

  updateNotice(manager: EntityManager, input: AdminNoticeUpdateInput): Promise<AdminCommunicationNoticeDomain | null> {
    return updateAdminNoticeRow(manager, input);
  }

  touchForBroadcast(manager: EntityManager, libraryId: string, id: string, scopedBranchId?: string): Promise<AdminNoticeBroadcastSqlRow | null> {
    return touchNoticeForBroadcast(manager, libraryId, id, scopedBranchId);
  }

  recordReadReceipt(manager: EntityManager, libraryId: string, noticeId: string, userId: string): Promise<{ alreadyRead: boolean; readAt: string | null }> {
    return recordAdminNoticeReadReceipt(manager, libraryId, noticeId, userId);
  }

  softDeleteNotice(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<{ id: string } | null> {
    return softDeleteAdminNoticeRow(manager, libraryId, id, branchId);
  }

  insertAuditLog(manager: EntityManager, input: AdminNoticeAuditLogInput): Promise<void> {
    return insertNoticeAuditLog(manager, input);
  }

  insertOutboxEvent(manager: EntityManager, input: AdminNoticeOutboxEventInput): Promise<void> {
    return insertNoticeOutboxEvent(manager, input);
  }
}
