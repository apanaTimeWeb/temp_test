// RESPONSIBILITY: Thin facade repository delegating reads, payment writes, ledger postings, audit, and outbox events.
// FLOW: AdminFinancePaymentsService -> AdminFinancePaymentsRepository -> read/write repositories

import { Injectable } from '@nestjs/common';

import { AdminFinancePaymentsConflictException } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-exceptions/admin-finance-payments.exceptions.js';
import { AdminFinancePaymentsMapper } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments.mapper.js';
import {
  findActorDisplayNameById,
  findPaymentStatus,
  memberExistsForBranch,
  queryManagerFinesAndWaivers,
  queryPaymentMemberOptions,
  queryPaymentsByLibraryId,
  type AdminFineWaiverOverviewRow,
  type AdminPaymentMemberOptionRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-read.repository.js';
import {
  insertPaymentAndSyncLedger,
  insertPaymentAuditLog,
  insertPaymentOutboxEvent,
  reversePaymentAndPostJournal,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-write.repository.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';
import type {
  AdminFinancePaymentAuditLogInput,
  AdminFinancePaymentCreateInput,
  AdminFinancePaymentOutboxEventInput,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types.js';

/**
 * [Scope: TENANT_DB] Thin facade over concern-split read/write repositories.
 */
@Injectable()
export class AdminFinancePaymentsRepository {
  constructor(private readonly mapper: AdminFinancePaymentsMapper) {}

  listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    mode?: string,
    page = 1,
    limit = 25,
    search?: string,
  ): Promise<{ items: AdminFinancePaymentDomain[]; total: number }> {
    return queryPaymentsByLibraryId(manager, this.mapper, libraryId, branchId, status, mode, page, limit, search);
  }

  listMemberOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    search?: string,
  ): Promise<AdminPaymentMemberOptionRow[]> {
    return queryPaymentMemberOptions(manager, libraryId, branchId, search);
  }

  listFinesAndWaivers(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    limit = 100,
  ): Promise<AdminFineWaiverOverviewRow[]> {
    return queryManagerFinesAndWaivers(manager, libraryId, branchId, limit);
  }

  memberExists(manager: EntityManager, libraryId: string, branchId: string, memberId: string): Promise<boolean> {
    return memberExistsForBranch(manager, libraryId, branchId, memberId);
  }

  findActorDisplayName(manager: EntityManager, actorId: string): Promise<string> {
    return findActorDisplayNameById(manager, actorId);
  }

  async createPayment(
    manager: EntityManager,
    input: AdminFinancePaymentCreateInput,
  ): Promise<AdminFinancePaymentDomain> {
    const row = await insertPaymentAndSyncLedger(manager, input);
    return this.mapper.toDomain(row);
  }

  async reversePayment(
    manager: EntityManager,
    libraryId: string,
    paymentId: string,
    branchId?: string,
  ): Promise<AdminFinancePaymentDomain | null> {
    const row = await reversePaymentAndPostJournal(manager, libraryId, paymentId, branchId);
    if (!row) {
      const existingStatus = await findPaymentStatus(manager, libraryId, paymentId, branchId);
      if (existingStatus) {
        throw new AdminFinancePaymentsConflictException(`Payment cannot be reversed from status ${existingStatus}`);
      }
      return null;
    }
    return this.mapper.toDomain(row);
  }

  recordAuditLog(manager: EntityManager, input: AdminFinancePaymentAuditLogInput): Promise<void> {
    return insertPaymentAuditLog(manager, input);
  }

  recordOutboxEvent(manager: EntityManager, input: AdminFinancePaymentOutboxEventInput): Promise<void> {
    return insertPaymentOutboxEvent(manager, input);
  }
}
