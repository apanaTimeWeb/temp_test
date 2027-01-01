// RESPONSIBILITY: Thin repository facade delegating member directory SQL to read/write/ledger modules (Rule 7, Rule 75).
// FLOW: AdminMembersDirectoryService -> AdminMembersDirectoryRepository -> read/write/ledger repositories

import { Injectable } from '@nestjs/common';

import {
  checkBranchExists,
  lockMemberForUpdate,
  queryMemberById,
  queryMemberFormOptions,
  queryMembersList,
  readAdminMemberPhotoFile,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-read.repository.js';
import {
  insertMemberAndClaimResources,
  insertMemberAuditLog,
  insertMemberOutboxEvent,
  softDeleteMemberRecord,
  updateMemberRecord,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-write.repository.js';
import {
  insertMemberWaiverAndLedger,
  queryMemberLedger,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-ledger.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersDirectoryDomain,
  AdminMemberLedgerDomain,
  AdminMemberWaiverDomain,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-domain/admin-members-directory.domain.js';
import type {
  MemberAuditLogInput,
  MemberCreateInput,
  MemberListFilter,
  MemberOptionsResult,
  MemberOutboxEventInput,
  MemberSqlRow,
  MemberUpdatePatch,
  MemberWaiverInput,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types.js';

@Injectable()
export class AdminMembersDirectoryRepository {
  /** Lists tenant-scoped members with escaped search and deterministic sorting. */
  listByLibraryId(manager: EntityManager, filter: MemberListFilter): Promise<{ items: AdminMembersDirectoryDomain[]; total: number }> {
    return queryMembersList(manager, filter);
  }
  /** Finds a single active member scoped to libraryId and optional branchId. */
  findById(manager: EntityManager, libraryId: string, memberId: string, branchId?: string): Promise<AdminMembersDirectoryDomain | null> {
    return queryMemberById(manager, libraryId, memberId, branchId);
  }
  /** Reads private member avatar photo bytes from scoped local storage. */
  readMemberPhoto(manager: EntityManager, libraryId: string, memberId: string, branchId?: string): Promise<{ buffer: Buffer; mimeType: string; fileName: string } | null> {
    return readAdminMemberPhotoFile(manager, libraryId, memberId, branchId);
  }
  /** Locks an active member row with FOR UPDATE inside a transaction. */
  findForUpdate(manager: EntityManager, libraryId: string, memberId: string, branchId?: string): Promise<MemberSqlRow | null> {
    return lockMemberForUpdate(manager, libraryId, memberId, branchId);
  }
  /** Checks whether branch belongs to tenant library. */
  branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return checkBranchExists(manager, libraryId, branchId);
  }
  /** Creates a member, claims optional seat/locker/enquiry, and posts balanced ledger journals. */
  createMember(manager: EntityManager, input: MemberCreateInput): Promise<AdminMembersDirectoryDomain> {
    return insertMemberAndClaimResources(manager, input);
  }
  /** Updates member profile/status/allocation fields. */
  updateMember(manager: EntityManager, libraryId: string, memberId: string, patch: MemberUpdatePatch, branchId?: string): Promise<AdminMembersDirectoryDomain | null> {
    return updateMemberRecord(manager, libraryId, memberId, patch, branchId);
  }
  /** Soft-deletes a member scoped to libraryId and optional branchId. */
  softDeleteMember(manager: EntityManager, libraryId: string, memberId: string, branchId?: string): Promise<boolean> {
    return softDeleteMemberRecord(manager, libraryId, memberId, branchId);
  }
  /** Reads member payments, waivers, blacklist incidents, and audit activities. */
  getMemberLedger(manager: EntityManager, libraryId: string, memberId: string, branchId?: string): Promise<AdminMemberLedgerDomain | null> {
    return queryMemberLedger(manager, libraryId, memberId, branchId);
  }
  /** Grants a fee waiver, adjusts due balance, and posts balanced concession ledger entries. */
  grantMemberWaiver(manager: EntityManager, input: MemberWaiverInput, member: { id: string; branchId: string; currency: string }): Promise<AdminMemberWaiverDomain | null> {
    return insertMemberWaiverAndLedger(manager, input, member);
  }
  /** Lists active plans, shifts, free seats, and free lockers (plus an edited member's assigned seat/locker) for member forms. */
  listOptions(manager: EntityManager, libraryId: string, branchId?: string, includeMemberId?: string): Promise<MemberOptionsResult> {
    return queryMemberFormOptions(manager, libraryId, branchId, includeMemberId);
  }
  /** Writes an audit trail record in public.audit_logs within the active transaction. */
  writeAuditLog(manager: EntityManager, input: MemberAuditLogInput): Promise<void> {
    return insertMemberAuditLog(manager, input);
  }
  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  writeOutboxEvent(manager: EntityManager, input: MemberOutboxEventInput): Promise<void> {
    return insertMemberOutboxEvent(manager, input);
  }
}
