// RESPONSIBILITY: Thin facade repository delegating reads, referral/voucher writes, ledger postings, audit, and outbox.
// FLOW: AdminFinanceReferralsService -> AdminFinanceReferralsRepository -> read/write repositories

import { Injectable } from '@nestjs/common';

import {
  findReferralBalance,
  memberExistsForReferralBranch,
  queryReferralsList,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals-read.repository.js';
import {
  debitAndIssueVoucher,
  insertReferralAndLedger,
  insertReferralAuditLog,
  insertReferralOutboxEvent,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals-write.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminFinanceReferralDomain,
  AdminFinanceReferralVoucherDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-domain/admin-finance-referrals.domain.js';
import type {
  ReferralAuditLogInput,
  ReferralCreateInput,
  ReferralOutboxEventInput,
  ReferralVoucherCreateInput,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-types/admin-finance-referrals.types.js';

/**
 * [Scope: TENANT_DB] Thin facade over concern-split read/write repositories.
 */
@Injectable()
export class AdminFinanceReferralsRepository {
  listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    page = 1,
    limit = 25,
    dateFrom?: string,
    dateTo?: string,
    search?: string,
  ): Promise<{ items: AdminFinanceReferralDomain[]; total: number }> {
    return queryReferralsList(manager, libraryId, branchId, page, limit, dateFrom, dateTo, search);
  }

  async createReferral(
    manager: EntityManager,
    input: ReferralCreateInput,
  ): Promise<AdminFinanceReferralDomain | null> {
    const exists = await memberExistsForReferralBranch(manager, input.libraryId, input.branchId, input.referrerMemberId);
    if (!exists) return null;
    return insertReferralAndLedger(manager, input);
  }

  findReferralBalance(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
    branchId?: string,
  ): Promise<{ id: string; balanceMinor: string } | null> {
    return findReferralBalance(manager, libraryId, referralId, branchId);
  }

  issueVoucher(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
    input: ReferralVoucherCreateInput,
    branchId?: string,
  ): Promise<AdminFinanceReferralVoucherDomain | null> {
    return debitAndIssueVoucher(manager, libraryId, referralId, input, branchId);
  }

  recordAuditLog(manager: EntityManager, input: ReferralAuditLogInput): Promise<void> {
    return insertReferralAuditLog(manager, input);
  }

  recordOutboxEvent(manager: EntityManager, input: ReferralOutboxEventInput): Promise<void> {
    return insertReferralOutboxEvent(manager, input);
  }
}
