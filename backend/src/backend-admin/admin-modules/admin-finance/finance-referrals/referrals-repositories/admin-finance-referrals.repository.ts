// RESPONSIBILITY: Thin facade repository delegating reads, referral/voucher writes, ledger postings, audit, and outbox.
// FLOW: AdminFinanceReferralsService -> AdminFinanceReferralsRepository -> read/write repositories

import { Injectable } from '@nestjs/common';

import { AdminFinanceReferralsConflictException } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-exceptions/admin-finance-referrals.exceptions.js';
import {
  findActiveReferralForMember,
  findReferralBalance,
  lockReferralForDelete,
  memberExistsForReferralBranch,
  queryReferralVouchers,
  queryReferralsList,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals-read.repository.js';
import {
  debitAndIssueVoucher,
  insertReferralAndLedger,
  insertReferralAuditLog,
  insertReferralOutboxEvent,
  softDeleteReferralAndReverse,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-repositories/admin-finance-referrals-write.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminFinanceReferralDomain,
  AdminFinanceReferralVoucherDomain,
} from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-domain/admin-finance-referrals.domain.js';
import type {
  LockedReferralForDelete,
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
    const referrer = await memberExistsForReferralBranch(manager, input.libraryId, input.branchId, input.referrerMemberId);
    if (!referrer) return null;
    const refName = referrer.name?.trim().toLowerCase() || '';
    const refCode = referrer.memberCode?.trim().toLowerCase() || '';
    const refDigits = (referrer.phone ?? '').replace(/\D/g, '');
    for (const raw of input.referredMemberNames) {
      const candidate = raw.trim().toLowerCase();
      const candDigits = raw.replace(/\D/g, '');
      const phoneMatch = refDigits.length >= 7 && candDigits === refDigits;
      if (candidate && (candidate === refName || candidate === refCode || phoneMatch)) {
        throw new AdminFinanceReferralsConflictException('Member cannot refer themselves');
      }
      if (candidate) {
        const dupRows = (await manager.query(
          `SELECT 1 AS ok FROM public.admin_referrals r
            WHERE r.library_id = $1::uuid AND r.deleted_at IS NULL
              AND EXISTS (
                SELECT 1 FROM jsonb_array_elements_text(COALESCE(r.referred_member_names, '[]'::jsonb)) AS nm
                 WHERE REGEXP_REPLACE(LOWER(BTRIM(nm)), '\\s+', ' ', 'g') = REGEXP_REPLACE(LOWER(BTRIM($2)), '\\s+', ' ', 'g')
              )
            LIMIT 1`,
          [input.libraryId, raw.trim()],
        )) as Array<{ ok: number }>;
        if (dupRows.length > 0) {
          throw new AdminFinanceReferralsConflictException('This referred member has already been claimed under a referral bonus');
        }
      }
    }
    return insertReferralAndLedger(manager, input);
  }

  findActiveReferralForMember(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    memberId: string,
  ): Promise<{ id: string } | null> {
    return findActiveReferralForMember(manager, libraryId, branchId, memberId);
  }

  findReferralBalance(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
    branchId?: string,
  ): Promise<{ id: string; balanceMinor: string } | null> {
    return findReferralBalance(manager, libraryId, referralId, branchId);
  }

  listVouchersByReferralId(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
    branchId?: string,
  ): Promise<AdminFinanceReferralVoucherDomain[]> {
    return queryReferralVouchers(manager, libraryId, referralId, branchId);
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

  lockReferralForDelete(
    manager: EntityManager,
    libraryId: string,
    referralId: string,
    branchId?: string,
  ): Promise<LockedReferralForDelete | null> {
    return lockReferralForDelete(manager, libraryId, referralId, branchId);
  }

  softDeleteReferral(
    manager: EntityManager,
    input: { libraryId: string; referralId: string; referrerMemberId: string; bonusEarnedMinor: string; currency: string; branchId?: string },
  ): Promise<boolean> {
    return softDeleteReferralAndReverse(manager, input);
  }
}
