// RESPONSIBILITY: Thin repository facade delegating security deposit SQL to read/write modules (Rule 7, Rule 75).
// FLOW: AdminFinanceSecurityDepositsService -> AdminFinanceSecurityDepositsRepository -> read/write repositories

import { Injectable } from '@nestjs/common';

import {
  checkMemberInBranch,
  findActiveHeldDeposit,
  findActorDisplayNameById,
  lockDepositForUpdate,
  queryDepositMemberOptions,
  queryDepositsList,
  queryMemberEffectiveCurrency,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits-read.repository.js';
import {
  insertDepositAndLedger,
  insertDepositAuditLog,
  insertDepositOutboxEvent,
  settleDepositAndLedger,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits-write.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminFinanceSecurityDepositDomain,
  AdminFinanceSecurityDepositMemberOptionDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-domain/admin-finance-security-deposits.domain.js';
import type {
  DepositAuditLogInput,
  DepositCreateInput,
  DepositListFilter,
  DepositMemberOptionsFilter,
  DepositOutboxEventInput,
  DepositSettleInput,
  DepositSqlRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-types/admin-finance-security-deposits.types.js';

@Injectable()
export class AdminFinanceSecurityDepositsRepository {
  /** Lists tenant-scoped members for deposit collection searchable dropdown. */
  listMemberOptions(
    manager: EntityManager,
    filter: DepositMemberOptionsFilter,
  ): Promise<AdminFinanceSecurityDepositMemberOptionDomain[]> {
    return queryDepositMemberOptions(manager, filter);
  }

  /**
   * Lists tenant-scoped security deposits with escaped LIKE search and deterministic sorting.
   */
  listByLibraryId(
    manager: EntityManager,
    filter: DepositListFilter,
  ): Promise<{ items: AdminFinanceSecurityDepositDomain[]; total: number }> {
    return queryDepositsList(manager, filter);
  }

  /**
   * Verifies member and branch belong to the same tenant library.
   */
  memberExists(manager: EntityManager, libraryId: string, branchId: string, memberId: string): Promise<boolean> {
    return checkMemberInBranch(manager, libraryId, branchId, memberId);
  }

  /** Resolves effective member currency, falling back to tenant dominant currency (FIN-13). */
  resolveMemberCurrency(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    memberId: string,
    defaultCurrency: string,
  ): Promise<string> {
    return queryMemberEffectiveCurrency(manager, libraryId, branchId, memberId, defaultCurrency);
  }

  /** Checks whether member already holds an active HELD security deposit in this branch. */
  findActiveHeldDeposit(manager: EntityManager, libraryId: string, branchId: string, memberId: string): Promise<{ id: string } | null> {
    return findActiveHeldDeposit(manager, libraryId, branchId, memberId);
  }

  /** Resolves display name of the verified authenticated actor from public.users. */
  findActorDisplayName(manager: EntityManager, actorId: string): Promise<string> {
    return findActorDisplayNameById(manager, actorId);
  }

  /**
   * Locks an active security deposit row with FOR UPDATE inside a transaction.
   */
  findForUpdate(
    manager: EntityManager,
    libraryId: string,
    depositId: string,
    branchId?: string,
  ): Promise<DepositSqlRow | null> {
    return lockDepositForUpdate(manager, libraryId, depositId, branchId);
  }

  /**
   * Inserts a HELD deposit and balanced double-entry ledger journal.
   */
  createDeposit(manager: EntityManager, input: DepositCreateInput): Promise<AdminFinanceSecurityDepositDomain> {
    return insertDepositAndLedger(manager, input);
  }

  /**
   * Updates deduction or settles deposit as REFUNDED/FORFEITED with balanced ledger journal.
   */
  settleDeposit(
    manager: EntityManager,
    libraryId: string,
    depositId: string,
    input: DepositSettleInput,
    branchId?: string,
  ): Promise<AdminFinanceSecurityDepositDomain | null> {
    return settleDepositAndLedger(manager, libraryId, depositId, input, branchId);
  }

  /**
   * Writes an audit trail record in public.audit_logs within the same transaction.
   */
  writeAuditLog(manager: EntityManager, input: DepositAuditLogInput): Promise<void> {
    return insertDepositAuditLog(manager, input);
  }

  /**
   * Writes a Rule 50 transactional outbox event in public.outbox_events within the same transaction.
   */
  writeOutboxEvent(manager: EntityManager, input: DepositOutboxEventInput): Promise<void> {
    return insertDepositOutboxEvent(manager, input);
  }
}
