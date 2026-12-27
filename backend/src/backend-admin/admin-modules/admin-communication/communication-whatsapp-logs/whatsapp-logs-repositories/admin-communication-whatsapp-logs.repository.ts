// RESPONSIBILITY: Facade repository delegating read and write concerns for public.admin_whatsapp_logs.
// FLOW: AdminCommunicationWhatsappLogsService -> repository facade -> read/write modules

import { Injectable } from '@nestjs/common';

import {
  checkWhatsappLogBranchOwnership,
  checkWhatsappLogMemberOwnership,
  checkWhatsappLogTemplateOwnership,
  findDefaultWhatsappLogBranchId,
  getAdminWhatsappLogByIdForUpdate,
  getAdminWhatsappLogsSummary,
  listAdminWhatsappLogs,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-repositories/admin-communication-whatsapp-logs-read.repository.js';
import {
  insertAdminWhatsappLog,
  insertWhatsappLogAuditLog,
  insertWhatsappLogOutboxEvent,
  updateAdminWhatsappLogStatusRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-repositories/admin-communication-whatsapp-logs-write.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminCommunicationWhatsappLogDomain,
  AdminCommunicationWhatsappLogsSummaryDomain,
  AdminWhatsappDeliveryStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';
import type {
  AdminWhatsappLogAuditLogInput,
  AdminWhatsappLogCreateInput,
  AdminWhatsappLogListFilter,
  AdminWhatsappLogOutboxEventInput,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-types/admin-communication-whatsapp-logs.types.js';

/** [Scope: TENANT_DB] Thin injectable repository facade for communication-whatsapp-logs. */
@Injectable()
export class AdminCommunicationWhatsappLogsRepository {
  listLogs(manager: EntityManager, filter: AdminWhatsappLogListFilter): Promise<{ items: AdminCommunicationWhatsappLogDomain[]; total: number }> {
    return listAdminWhatsappLogs(manager, filter);
  }

  getSummary(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminCommunicationWhatsappLogsSummaryDomain> {
    return getAdminWhatsappLogsSummary(manager, libraryId, branchId);
  }

  getByIdForUpdate(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminCommunicationWhatsappLogDomain | null> {
    return getAdminWhatsappLogByIdForUpdate(manager, libraryId, id, branchId);
  }

  branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return checkWhatsappLogBranchOwnership(manager, libraryId, branchId);
  }

  resolveDefaultBranchId(manager: EntityManager, libraryId: string): Promise<string | null> {
    return findDefaultWhatsappLogBranchId(manager, libraryId);
  }

  memberBelongsToBranch(manager: EntityManager, libraryId: string, branchId: string, memberId: string): Promise<boolean> {
    return checkWhatsappLogMemberOwnership(manager, libraryId, branchId, memberId);
  }

  templateBelongsToLibrary(manager: EntityManager, libraryId: string, templateId: string): Promise<boolean> {
    return checkWhatsappLogTemplateOwnership(manager, libraryId, templateId);
  }

  createLog(manager: EntityManager, input: AdminWhatsappLogCreateInput): Promise<AdminCommunicationWhatsappLogDomain> {
    return insertAdminWhatsappLog(manager, input);
  }

  updateStatus(
    manager: EntityManager,
    libraryId: string,
    id: string,
    status: AdminWhatsappDeliveryStatusType,
    errorMessage?: string | null,
    providerMessageId?: string | null,
    branchId?: string,
  ): Promise<AdminCommunicationWhatsappLogDomain | null> {
    return updateAdminWhatsappLogStatusRow(manager, libraryId, id, status, errorMessage, providerMessageId, branchId);
  }

  insertAuditLog(manager: EntityManager, input: AdminWhatsappLogAuditLogInput): Promise<void> {
    return insertWhatsappLogAuditLog(manager, input);
  }

  insertOutboxEvent(manager: EntityManager, input: AdminWhatsappLogOutboxEventInput): Promise<void> {
    return insertWhatsappLogOutboxEvent(manager, input);
  }
}
