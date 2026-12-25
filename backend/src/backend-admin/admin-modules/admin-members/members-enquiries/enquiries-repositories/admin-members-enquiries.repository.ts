// RESPONSIBILITY: Thin repository facade delegating enquiry SQL to read/write modules (Rule 7, Rule 75).
// FLOW: AdminMembersEnquiriesService -> AdminMembersEnquiriesRepository -> read/write repositories

import { Injectable } from '@nestjs/common';

import {
  checkBranchExists,
  checkMemberExists,
  lockEnquiryForUpdate,
  queryEnquiriesList,
  queryEnquiryById,
  queryShiftOptions,
  queryStaffOptions,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries-read.repository.js';
import {
  insertEnquiryAuditLog,
  insertEnquiryFollowUpRecord,
  insertEnquiryOutboxEvent,
  insertEnquiryRecord,
  softDeleteEnquiryRecord,
  updateEnquiryRecord,
  updateEnquiryStatusRecord,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries-write.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersEnquiryDomain,
  AdminMembersEnquiryFollowUpDomain,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';
import type {
  AdminEnquiryAuditLogInput,
  AdminEnquiryCreateInput,
  AdminEnquiryDbRow,
  AdminEnquiryFollowUpInput,
  AdminEnquiryListFilter,
  AdminEnquiryOutboxEventInput,
  AdminEnquiryShiftOption,
  AdminEnquiryStaffOption,
  AdminEnquiryUpdatePatch,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-types/admin-members-enquiries.types.js';

@Injectable()
export class AdminMembersEnquiriesRepository {
  /** Lists tenant-scoped enquiries with escaped search and deterministic sorting. */
  listByLibraryId(manager: EntityManager, filter: AdminEnquiryListFilter): Promise<{ items: AdminMembersEnquiryDomain[]; total: number }> {
    return queryEnquiriesList(manager, filter);
  }
  /** Finds enquiry detail with follow-ups scoped to libraryId and optional branchId. */
  findById(manager: EntityManager, libraryId: string, enquiryId: string, branchId?: string): Promise<AdminMembersEnquiryDomain | null> {
    return queryEnquiryById(manager, libraryId, enquiryId, branchId);
  }
  /** Locks an active enquiry row with FOR UPDATE inside a transaction. */
  findForUpdate(manager: EntityManager, libraryId: string, enquiryId: string, branchId?: string): Promise<AdminEnquiryDbRow | null> {
    return lockEnquiryForUpdate(manager, libraryId, enquiryId, branchId);
  }
  /** Checks whether branch belongs to tenant library. */
  branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return checkBranchExists(manager, libraryId, branchId);
  }
  /** Checks whether converted member ID belongs to tenant library. */
  memberExists(manager: EntityManager, libraryId: string, memberId: string): Promise<boolean> {
    return checkMemberExists(manager, libraryId, memberId);
  }
  /** Inserts a new enquiry lead with tenant-timezone default enquiry_date. */
  createEnquiry(manager: EntityManager, input: AdminEnquiryCreateInput): Promise<AdminMembersEnquiryDomain> {
    return insertEnquiryRecord(manager, input);
  }
  /** Updates editable enquiry profile fields under tenant and optional branch scope. */
  updateEnquiry(manager: EntityManager, libraryId: string, enquiryId: string, patch: AdminEnquiryUpdatePatch, branchId?: string): Promise<AdminMembersEnquiryDomain | null> {
    return updateEnquiryRecord(manager, libraryId, enquiryId, patch, branchId);
  }
  /** Soft-deletes an enquiry scoped to libraryId and optional branchId. */
  softDeleteEnquiry(manager: EntityManager, libraryId: string, enquiryId: string, branchId?: string): Promise<boolean> {
    return softDeleteEnquiryRecord(manager, libraryId, enquiryId, branchId);
  }
  /** Updates enquiry status and clears stale lost_reason outside LOST. */
  updateStatus(manager: EntityManager, libraryId: string, enquiryId: string, status: string, lostReason: string | null, convertedMemberId: string | null, branchId?: string): Promise<AdminMembersEnquiryDomain | null> {
    return updateEnquiryStatusRecord(manager, libraryId, enquiryId, status, lostReason, convertedMemberId, branchId);
  }
  /** Appends a follow-up entry linked to an active tenant-scoped enquiry. */
  addFollowUp(manager: EntityManager, libraryId: string, enquiryId: string, input: AdminEnquiryFollowUpInput, branchId?: string): Promise<AdminMembersEnquiryFollowUpDomain | null> {
    return insertEnquiryFollowUpRecord(manager, libraryId, enquiryId, input, branchId);
  }
  /** Lists active staff counselors with explicit admin_staff_status_enum cast. */
  listStaffOptions(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminEnquiryStaffOption[]> {
    return queryStaffOptions(manager, libraryId, branchId);
  }
  /** Lists active shift options for CRM enquiry intake. */
  listShiftOptions(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminEnquiryShiftOption[]> {
    return queryShiftOptions(manager, libraryId, branchId);
  }
  /** Writes an audit trail record in public.audit_logs within the active transaction. */
  writeAuditLog(manager: EntityManager, input: AdminEnquiryAuditLogInput): Promise<void> {
    return insertEnquiryAuditLog(manager, input);
  }
  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  writeOutboxEvent(manager: EntityManager, input: AdminEnquiryOutboxEventInput): Promise<void> {
    return insertEnquiryOutboxEvent(manager, input);
  }
}
