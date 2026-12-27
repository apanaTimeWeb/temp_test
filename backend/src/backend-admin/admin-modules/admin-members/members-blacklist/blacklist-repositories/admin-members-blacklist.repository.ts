// RESPONSIBILITY: Thin repository facade delegating blacklist SQL to read/write modules (Rule 7, Rule 75).
// FLOW: AdminMembersBlacklistService -> AdminMembersBlacklistRepository -> read/write repositories

import { Injectable } from '@nestjs/common';

import {
  checkBranchExists,
  checkMemberExists,
  findActorDisplayNameById,
  findMemberAuditSnapshotById,
  findMemberByPhoneDigits,
  lockBlacklistEntryForUpdate,
  queryBlacklistEntries,
  queryBlacklistSeatOptions,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-repositories/admin-members-blacklist-read.repository.js';
import {
  insertBlacklistAndBlockMember,
  insertBlacklistAuditLog,
  insertBlacklistOutboxEvent,
  revokeBlacklistAndRestoreMember,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-repositories/admin-members-blacklist-write.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersBlacklistDomain } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-domain/admin-members-blacklist.domain.js';
import type {
  BlacklistAuditLogInput,
  BlacklistCreateInput,
  BlacklistListFilter,
  BlacklistOutboxEventInput,
  BlacklistRevokeInput,
  BlacklistSqlRow,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-types/admin-members-blacklist.types.js';

@Injectable()
export class AdminMembersBlacklistRepository {
  /** Lists tenant-scoped blacklist entries with escaped LIKE search and deterministic sort. */
  listByLibraryId(manager: EntityManager, filter: BlacklistListFilter): Promise<{ items: AdminMembersBlacklistDomain[]; total: number }> {
    return queryBlacklistEntries(manager, filter);
  }
  /** Lists tenant/branch-scoped seat codes from public.admin_seats for previous-seat selection. */
  listSeatOptions(manager: EntityManager, libraryId: string, branchId?: string): Promise<Array<{ id: string; seatCode: string; branchId: string; status: string }>> {
    return queryBlacklistSeatOptions(manager, libraryId, branchId);
  }
  /** Checks whether branch belongs to tenant library. */
  branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return checkBranchExists(manager, libraryId, branchId);
  }
  /** Checks whether member belongs to tenant library and optional branch. */
  memberExists(manager: EntityManager, libraryId: string, memberId: string, branchId: string | null): Promise<boolean> {
    return checkMemberExists(manager, libraryId, memberId, branchId);
  }
  /** Looks up member ID by normalized trailing phone digits. */
  findMemberByPhone(manager: EntityManager, libraryId: string, digits: string, branchId: string | null): Promise<string | null> {
    return findMemberByPhoneDigits(manager, libraryId, digits, branchId);
  }
  /** Resolves display name of the verified authenticated actor from public.users. */
  findActorDisplayName(manager: EntityManager, actorId: string): Promise<string> {
    return findActorDisplayNameById(manager, actorId);
  }
  /** Fetches pre-block member status, seat_id, and locker_id snapshot for audit_logs. */
  findMemberAuditSnapshot(manager: EntityManager, libraryId: string, memberId: string): Promise<Record<string, unknown> | null> {
    return findMemberAuditSnapshotById(manager, libraryId, memberId);
  }
  /** Locks an active blacklist entry with FOR UPDATE inside a transaction. */
  findForUpdate(manager: EntityManager, libraryId: string, entryId: string, branchId?: string): Promise<BlacklistSqlRow | null> {
    return lockBlacklistEntryForUpdate(manager, libraryId, entryId, branchId);
  }
  /** Inserts blacklist record and blocks linked member when resolved. */
  createBlacklistEntry(manager: EntityManager, input: BlacklistCreateInput): Promise<AdminMembersBlacklistDomain> {
    return insertBlacklistAndBlockMember(manager, input);
  }
  /** Revokes an active ban and restores member access if no other active ban remains. */
  revokeBlacklistEntry(manager: EntityManager, libraryId: string, entryId: string, input: BlacklistRevokeInput, branchId?: string): Promise<AdminMembersBlacklistDomain | null> {
    return revokeBlacklistAndRestoreMember(manager, libraryId, entryId, input, branchId);
  }
  /** Writes an audit trail record in public.audit_logs within the active transaction. */
  writeAuditLog(manager: EntityManager, input: BlacklistAuditLogInput): Promise<void> {
    return insertBlacklistAuditLog(manager, input);
  }
  /** Writes a Rule 50 transactional outbox event in public.outbox_events within the active transaction. */
  writeOutboxEvent(manager: EntityManager, input: BlacklistOutboxEventInput): Promise<void> {
    return insertBlacklistOutboxEvent(manager, input);
  }
}
