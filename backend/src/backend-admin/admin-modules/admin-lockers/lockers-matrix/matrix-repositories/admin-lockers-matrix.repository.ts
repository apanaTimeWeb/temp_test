// RESPONSIBILITY: Thin repository facade delegating locker matrix SQL to read/write/policy modules (Rule 7, Rule 75).
// FLOW: AdminLockersMatrixService -> AdminLockersMatrixRepository -> read/write/policy repositories

import { Injectable } from '@nestjs/common';

import {
  checkBranchExists,
  checkMemberInBranch,
  findMemberIdByCodeOrName,
  lockLockerForUpdate,
  queryLockerMemberPreview,
  queryLockersList,
  type LockerMemberPreviewItem,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-read.repository.js';
import {
  hasActiveMemberLocker,
  insertLockerAuditLog,
  insertLockerOutboxEvent,
  insertLockerRecord,
  softDeleteLockerRecord,
  updateLockerRecord,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-write.repository.js';
import {
  queryLockerPolicy,
  upsertLockerPolicyRecord,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-policy.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminLockerPolicyDomain,
  AdminLockersMatrixDomain,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-domain/admin-lockers-matrix.domain.js';
import type {
  LockerAuditLogInput,
  LockerListFilter,
  LockerOutboxEventInput,
  LockerPolicyUpsertInput,
  LockerSqlRow,
  LockerUpdatePatch,
} from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-types/admin-lockers-matrix.types.js';

@Injectable()
export class AdminLockersMatrixRepository {
  /** Lists tenant-scoped lockers with escaped search and deterministic sorting. */
  listByLibraryId(manager: EntityManager, filter: LockerListFilter): Promise<{ items: AdminLockersMatrixDomain[]; total: number }> {
    return queryLockersList(manager, filter);
  }
  /** Checks whether branch belongs to tenant library. */
  branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return checkBranchExists(manager, libraryId, branchId);
  }
  /** Checks whether member belongs to tenant library and branch. */
  memberExists(manager: EntityManager, libraryId: string, branchId: string, memberId: string): Promise<boolean> {
    return checkMemberInBranch(manager, libraryId, branchId, memberId);
  }
  /** Resolves member ID inside branch by smart ID or name. */
  findMemberByCodeOrName(manager: EntityManager, libraryId: string, branchId: string, smartId?: string, studentName?: string): Promise<string | undefined> {
    return findMemberIdByCodeOrName(manager, libraryId, branchId, smartId, studentName);
  }
  /** Lists up to 8 read-only active member previews (masked phone + shift) for locker allocation confirmation. */
  previewMembers(manager: EntityManager, libraryId: string, branchId: string | undefined, q: string): Promise<LockerMemberPreviewItem[]> {
    return queryLockerMemberPreview(manager, libraryId, branchId, q);
  }
  /** Locks an active locker row with FOR UPDATE inside a transaction. */
  findForUpdate(manager: EntityManager, libraryId: string, lockerId: string, branchId?: string): Promise<LockerSqlRow | null> {
    return lockLockerForUpdate(manager, libraryId, lockerId, branchId);
  }
  /** Checks whether member already holds another OCCUPIED locker. */
  memberHasActiveLocker(manager: EntityManager, libraryId: string, excludeLockerId: string, memberId: string): Promise<boolean> {
    return hasActiveMemberLocker(manager, libraryId, excludeLockerId, memberId);
  }
  /** Creates a single FREE locker record. */
  createLocker(manager: EntityManager, libraryId: string, branchId: string, lockerCode: string): Promise<AdminLockersMatrixDomain> {
    return insertLockerRecord(manager, libraryId, branchId, lockerCode);
  }
  /** Updates locker status or allotment fields. */
  updateLocker(manager: EntityManager, libraryId: string, lockerId: string, patch: LockerUpdatePatch, branchId?: string): Promise<AdminLockersMatrixDomain | null> {
    return updateLockerRecord(manager, libraryId, lockerId, patch, branchId);
  }
  /** Soft-deletes a non-occupied locker record. */
  softDeleteLocker(manager: EntityManager, libraryId: string, lockerId: string, branchId?: string): Promise<boolean> {
    return softDeleteLockerRecord(manager, libraryId, lockerId, branchId);
  }
  /** Reads branch override or tenant default locker policy. */
  getPolicy(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminLockerPolicyDomain> {
    return queryLockerPolicy(manager, libraryId, branchId);
  }
  /** Upserts locker pricing policy for tenant default or branch override. */
  upsertPolicy(manager: EntityManager, libraryId: string, input: LockerPolicyUpsertInput): Promise<AdminLockerPolicyDomain> {
    return upsertLockerPolicyRecord(manager, libraryId, input);
  }
  /** Writes an audit log record within the active transaction. */
  writeAuditLog(manager: EntityManager, input: LockerAuditLogInput): Promise<void> {
    return insertLockerAuditLog(manager, input);
  }
  /** Writes a Rule 50 transactional outbox event within the active transaction. */
  writeOutboxEvent(manager: EntityManager, input: LockerOutboxEventInput): Promise<void> {
    return insertLockerOutboxEvent(manager, input);
  }
}
