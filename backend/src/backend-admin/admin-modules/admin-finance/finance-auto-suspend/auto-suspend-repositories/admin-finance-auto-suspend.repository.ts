// RESPONSIBILITY: Thin facade repository delegating reads, locks, writes, audits, and outbox events for finance auto-suspend.
// FLOW: AdminFinanceAutoSuspendService -> AdminFinanceAutoSuspendRepository -> read/write repositories

import { Injectable } from '@nestjs/common';

import {
  branchExistsForLibrary,
  findExistingRuleByBranch,
  findMemberForRestoreLock,
  queryAutoSuspendRulesList,
  querySuspendedMembersList,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-repositories/admin-finance-auto-suspend-read.repository.js';
import {
  executeAutoSuspendUpdates,
  insertAutoSuspendAuditLog,
  insertAutoSuspendOutboxEvent,
  restoreSuspendedMemberRow,
  upsertAutoSuspendRuleRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-repositories/admin-finance-auto-suspend-write.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinanceAutoSuspendRuleDomain } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-domain/admin-finance-auto-suspend.domain.js';
import type {
  AutoSuspendAuditLogInput,
  AutoSuspendOutboxEventInput,
  AutoSuspendUpsertInput,
  SuspendedMemberItem,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-types/admin-finance-auto-suspend.types.js';

/**
 * [Scope: TENANT_DB] Thin facade over concern-split read/write repositories.
 */
@Injectable()
export class AdminFinanceAutoSuspendRepository {
  branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return branchExistsForLibrary(manager, libraryId, branchId);
  }

  findRuleByBranch(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
  ): Promise<{
    enabled?: boolean;
    overdue_grace_days?: number;
    max_consecutive_absent_days?: number;
    release_seat_on_suspend?: boolean;
    send_whatsapp_warning?: boolean;
  } | null> {
    return findExistingRuleByBranch(manager, libraryId, branchId);
  }

  listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    page = 1,
    limit = 25,
  ): Promise<{ items: AdminFinanceAutoSuspendRuleDomain[]; total: number }> {
    return queryAutoSuspendRulesList(manager, libraryId, branchId, page, limit);
  }

  async upsertRule(
    manager: EntityManager,
    input: AutoSuspendUpsertInput,
  ): Promise<AdminFinanceAutoSuspendRuleDomain | null> {
    const exists = await branchExistsForLibrary(manager, input.libraryId, input.branchId);
    if (!exists) return null;
    return upsertAutoSuspendRuleRow(manager, input);
  }

  async executeAutoSuspend(manager: EntityManager, libraryId: string, branchId: string): Promise<number> {
    const { items } = await queryAutoSuspendRulesList(manager, libraryId, branchId, 1, 1);
    const rule = items[0];
    if (!rule || !rule.enabled) return 0;
    const ids = await executeAutoSuspendUpdates(manager, libraryId, branchId, rule);
    return ids.length;
  }

  findMemberForRestore(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    branchId?: string,
  ): Promise<{ id: string; branchId: string | null; status: string } | null> {
    return findMemberForRestoreLock(manager, libraryId, memberId, branchId);
  }

  listSuspendedMembers(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    page = 1,
    limit = 50,
  ): Promise<{ items: SuspendedMemberItem[]; total: number }> {
    return querySuspendedMembersList(manager, libraryId, branchId, page, limit);
  }

  restoreSuspendedMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    branchId?: string,
  ): Promise<{ id: string; status: string } | null> {
    return restoreSuspendedMemberRow(manager, libraryId, memberId, branchId);
  }

  recordAuditLog(manager: EntityManager, input: AutoSuspendAuditLogInput): Promise<void> {
    return insertAutoSuspendAuditLog(manager, input);
  }

  recordOutboxEvent(manager: EntityManager, input: AutoSuspendOutboxEventInput): Promise<void> {
    return insertAutoSuspendOutboxEvent(manager, input);
  }
}
