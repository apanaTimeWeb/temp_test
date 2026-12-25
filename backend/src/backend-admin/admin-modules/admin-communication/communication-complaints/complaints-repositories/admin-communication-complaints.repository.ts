// RESPONSIBILITY: Facade repository delegating read and write concerns for public.admin_complaints.
// FLOW: AdminCommunicationComplaintsService -> AdminCommunicationComplaintsRepository -> read/write modules

import { Injectable } from '@nestjs/common';

import {
  checkComplaintBranchOwnership,
  checkComplaintMemberOwnership,
  getAdminComplaintByIdForUpdate,
  listAdminComplaints,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-repositories/admin-communication-complaints-read.repository.js';
import {
  insertAdminComplaint,
  insertComplaintAuditLog,
  insertComplaintOutboxEvent,
  updateAdminComplaintStatusRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-repositories/admin-communication-complaints-write.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminCommunicationComplaintDomain } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';
import type {
  AdminComplaintAuditLogInput,
  AdminComplaintCreateInput,
  AdminComplaintListFilter,
  AdminComplaintOutboxEventInput,
  AdminComplaintUpdateStatusInput,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-types/admin-communication-complaints.types.js';

/** [Scope: TENANT_DB] Thin injectable repository facade for communication-complaints. */
@Injectable()
export class AdminCommunicationComplaintsRepository {
  listComplaints(manager: EntityManager, filter: AdminComplaintListFilter): Promise<{ items: AdminCommunicationComplaintDomain[]; total: number }> {
    return listAdminComplaints(manager, filter);
  }

  getByIdForUpdate(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminCommunicationComplaintDomain | null> {
    return getAdminComplaintByIdForUpdate(manager, libraryId, id, branchId);
  }

  branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return checkComplaintBranchOwnership(manager, libraryId, branchId);
  }

  memberBelongsToBranch(manager: EntityManager, libraryId: string, branchId: string, memberId: string): Promise<boolean> {
    return checkComplaintMemberOwnership(manager, libraryId, branchId, memberId);
  }

  createComplaint(manager: EntityManager, input: AdminComplaintCreateInput): Promise<AdminCommunicationComplaintDomain> {
    return insertAdminComplaint(manager, input);
  }

  updateStatus(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: AdminComplaintUpdateStatusInput,
    branchId?: string,
  ): Promise<AdminCommunicationComplaintDomain | null> {
    return updateAdminComplaintStatusRow(manager, libraryId, id, input, branchId);
  }

  insertAuditLog(manager: EntityManager, input: AdminComplaintAuditLogInput): Promise<void> {
    return insertComplaintAuditLog(manager, input);
  }

  insertOutboxEvent(manager: EntityManager, input: AdminComplaintOutboxEventInput): Promise<void> {
    return insertComplaintOutboxEvent(manager, input);
  }
}
