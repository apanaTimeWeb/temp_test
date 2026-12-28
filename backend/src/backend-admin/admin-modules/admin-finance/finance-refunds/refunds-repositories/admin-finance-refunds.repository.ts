// RESPONSIBILITY: Thin repository facade delegating finance refund SQL to read/write modules (Rule 7, Rule 75).
// FLOW: AdminFinanceRefundsService -> AdminFinanceRefundsRepository -> read/write repositories

import { Injectable } from '@nestjs/common';

import {
  lockRefundForUpdate,
  queryRefundsList,
  queryStandaloneRefundMemberBounds,
  verifyMemberAndOptionalLinks,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-repositories/admin-finance-refunds-read.repository.js';
import {
  insertRefundAuditLog,
  insertRefundOutboxEvent,
  insertRefundRecord,
  updateRefundRecordAndLedger,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-repositories/admin-finance-refunds-write.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinanceRefundDomain } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-domain/admin-finance-refunds.domain.js';
import type {
  RefundAuditLogInput,
  RefundCreateInput,
  RefundListFilter,
  RefundOutboxEventInput,
  RefundSqlRow,
  RefundStatusUpdateInput,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-types/admin-finance-refunds.types.js';

@Injectable()
export class AdminFinanceRefundsRepository {
  /**
   * Lists tenant-scoped refunds with timezone-aware date bounds and escaped LIKE search.
   */
  listByLibraryId(
    manager: EntityManager,
    filter: RefundListFilter,
  ): Promise<{ items: AdminFinanceRefundDomain[]; total: number }> {
    return queryRefundsList(manager, filter);
  }

  /**
   * Verifies member, optional payment, and optional security deposit belong to tenant/branch.
   */
  verifyLinks(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    memberId: string,
    paymentId: string | null,
    securityDepositId: string | null,
  ): Promise<'OK' | 'MEMBER_NOT_FOUND' | 'PAYMENT_NOT_FOUND' | 'DEPOSIT_NOT_FOUND'> {
    return verifyMemberAndOptionalLinks(manager, libraryId, branchId, memberId, paymentId, securityDepositId);
  }

  /**
   * Locks an active refund row with FOR UPDATE inside a transaction.
   */
  findForUpdate(
    manager: EntityManager,
    libraryId: string,
    refundId: string,
    branchId?: string,
  ): Promise<RefundSqlRow | null> {
    return lockRefundForUpdate(manager, libraryId, refundId, branchId);
  }

  /** Loads and locks member currency + standalone refund bounds (FIN-01). */
  getStandaloneRefundMemberBounds(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    memberId: string,
  ): Promise<{ currency?: string | null; total_paid_minor?: string; total_refunded_minor?: string } | null> {
    return queryStandaloneRefundMemberBounds(manager, libraryId, branchId, memberId);
  }

  /**
   * Inserts a new refund request record in PENDING status.
   */
  createRefund(manager: EntityManager, input: RefundCreateInput): Promise<AdminFinanceRefundDomain> {
    return insertRefundRecord(manager, input);
  }

  /**
   * Updates refund status using explicit enum cast and posts balanced double-entry ledger rows on settlement.
   */
  updateStatus(
    manager: EntityManager,
    libraryId: string,
    refundId: string,
    input: RefundStatusUpdateInput,
    branchId?: string,
  ): Promise<AdminFinanceRefundDomain | null> {
    return updateRefundRecordAndLedger(manager, libraryId, refundId, input, branchId);
  }

  /**
   * Writes an audit trail record in public.audit_logs within the same transaction.
   */
  writeAuditLog(manager: EntityManager, input: RefundAuditLogInput): Promise<void> {
    return insertRefundAuditLog(manager, input);
  }

  /**
   * Writes a Rule 50 transactional outbox event in public.outbox_events within the same transaction.
   */
  writeOutboxEvent(manager: EntityManager, input: RefundOutboxEventInput): Promise<void> {
    return insertRefundOutboxEvent(manager, input);
  }
}
