// RESPONSIBILITY: Service orchestrating payment promises CRUD, bounded formula-safe CSV export, and fulfillment.
// FLOW: controllers -> ManagerFinancePaymentPromisesService -> read/write repositories -> ApiSuccess envelope

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_PAYMENT_PROMISES_LIMITS,
  MANAGER_PAYMENT_PROMISES_MESSAGES,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';
import { ManagerFinancePaymentPromisesNotFoundException, ManagerFinancePaymentPromisesValidationException } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-exceptions/manager-finance-payment-promises.exceptions.js';
import { ManagerFinancePaymentPromisesReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-read.repository.js';
import { ManagerFinancePaymentPromisesRepository } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises.repository.js';
import {
  assertPtpDb,
  assertPtpUuid,
  assertValidPtpDate,
  escapePtpCsvCell,
  normalizePtpPaymentMode,
  normalizePtpStatusFilter,
  resolvePtpRequestId,
  resolveScopedPtpBranch,
  runPtpOp,
  sanitizePtpText,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-services/manager-finance-payment-promises-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerFinancePaymentPromiseCandidateDomain,
  ManagerFinancePaymentPromiseDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-domain/manager-finance-payment-promises.domain.js';
import type {
  CreateManagerPaymentPromiseDto,
  ManagerPaymentPromisesQueryDto,
  MarkPaymentPromisePaidDto,
  UpdateManagerPaymentPromiseDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-dto/manager-finance-payment-promises.dto.js';
import type { ManagerPtpActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-types/manager-finance-payment-promises.types.js';

@Injectable()
export class ManagerFinancePaymentPromisesService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepo: ManagerFinancePaymentPromisesReadRepository,
    private readonly repository: ManagerFinancePaymentPromisesRepository,
  ) {}

  /** Lists payment promises within tenant and branch scope with canonical PaginationMeta. */
  async listPromises(
    libraryId: string | undefined,
    query: ManagerPaymentPromisesQueryDto,
    actor: ManagerPtpActorContext = {},
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain[]>> {
    const validLibraryId = assertPtpUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedPtpBranch(query.branchId, actor);
    const status = normalizePtpStatusFilter(query.status);
    const ds = assertPtpDb(this.dataSource);
    return runPtpOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinancePaymentPromisesNotFoundException('Branch not found');
      }
      const businessDate = await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const res = await this.readRepo.listPromises(ds.manager, validLibraryId, {
        branchId: scopedBranchId, status,
        search: sanitizePtpText(query.search, MANAGER_PAYMENT_PROMISES_LIMITS.SEARCH_MAX),
        page: query.page, limit: query.limit, businessDate,
      });
      return {
        success: true, message: MANAGER_PAYMENT_PROMISES_MESSAGES.PROMISES_LISTED, data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolvePtpRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  /** Lists branch-scoped member candidates eligible for payment promise creation. */
  async listMemberCandidates(
    libraryId: string | undefined,
    actor: ManagerPtpActorContext = {},
    search?: string,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseCandidateDomain[]>> {
    const validLibraryId = assertPtpUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedPtpBranch(undefined, actor);
    const cleanSearch = sanitizePtpText(search, MANAGER_PAYMENT_PROMISES_LIMITS.SEARCH_MAX);
    const ds = assertPtpDb(this.dataSource);
    return runPtpOp(async () => ({
      success: true, message: MANAGER_PAYMENT_PROMISES_MESSAGES.MEMBERS_LISTED,
      data: await this.readRepo.listMemberCandidates(ds.manager, validLibraryId, scopedBranchId, cleanSearch),
      requestId: resolvePtpRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  /** Exports bounded multi-page formula-safe CSV using tenant library business date. */
  async exportCsv(
    libraryId: string | undefined,
    query: ManagerPaymentPromisesQueryDto,
    actor: ManagerPtpActorContext = {},
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = assertPtpUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedPtpBranch(query.branchId, actor);
    const status = normalizePtpStatusFilter(query.status);
    const search = sanitizePtpText(query.search, MANAGER_PAYMENT_PROMISES_LIMITS.SEARCH_MAX);
    const ds = assertPtpDb(this.dataSource);
    return runPtpOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinancePaymentPromisesNotFoundException('Branch not found');
      }
      const businessDate = await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const collected: ManagerFinancePaymentPromiseDomain[] = [];
      let page = 1;
      while (collected.length < MANAGER_PAYMENT_PROMISES_LIMITS.EXPORT_MAX_ROWS) {
        const chunk = await this.readRepo.listPromises(ds.manager, validLibraryId, {
          branchId: scopedBranchId, status, search, page, limit: MANAGER_PAYMENT_PROMISES_LIMITS.LIST_LIMIT_MAX, businessDate,
        });
        collected.push(...chunk.items);
        if (chunk.items.length < MANAGER_PAYMENT_PROMISES_LIMITS.LIST_LIMIT_MAX || collected.length >= chunk.total) break;
        page += 1;
      }
      const rows = collected.slice(0, MANAGER_PAYMENT_PROMISES_LIMITS.EXPORT_MAX_ROWS);
      const toMajor = (minor: number | bigint, currency = 'INR') => {
        const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
        let digits = 2;
        try { digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2; } catch { digits = 2; }
        const val = typeof minor === 'bigint' ? minor : BigInt(Math.trunc(Number(minor) || 0));
        const factor = 10n ** BigInt(digits);
        const abs = val < 0n ? -val : val;
        return digits === 0 ? `${val < 0n ? '-' : ''}${abs}` : `${val < 0n ? '-' : ''}${abs / factor}.${String(abs % factor).padStart(digits, '0')}`;
      };
      const header = ['Smart ID', 'Name', 'Phone', 'Promised Amount', 'Currency', 'Expected Date', 'Times Changed', 'Status'].join(',');
      const lines = rows.map((r) => {
        const cur = r.currency ?? 'INR';
        return [
          escapePtpCsvCell(r.smartId), escapePtpCsvCell(r.studentName), escapePtpCsvCell(r.phone),
          toMajor(r.promisedAmountMinor, cur), escapePtpCsvCell(cur), escapePtpCsvCell(r.expectedDate), String(r.timesChanged), escapePtpCsvCell(r.status),
        ].join(',');
      });
      return {
        success: true, message: MANAGER_PAYMENT_PROMISES_MESSAGES.PROMISES_EXPORTED,
        data: { filename: `manager-payment-promises-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: rows.length },
        requestId: resolvePtpRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  /** Creates a new payment promise with validated calendar date and branch ownership check. */
  async createPromise(
    libraryId: string | undefined,
    dto: CreateManagerPaymentPromiseDto,
    actor: ManagerPtpActorContext = {},
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain>> {
    const validLibraryId = assertPtpUuid(libraryId, 'libraryId');
    const validMemberId = assertPtpUuid(dto.memberId, 'memberId');
    const expectedDate = assertValidPtpDate(dto.expectedDate, 'expectedDate');
    const scopedActor: ManagerPtpActorContext = { ...actor, actorBranchId: resolveScopedPtpBranch(undefined, actor) };
    const ds = assertPtpDb(this.dataSource);
    return runPtpOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.createPromise(em, validLibraryId, {
          memberId: validMemberId, promisedAmountMinor: dto.promisedAmountMinor, expectedDate,
          notes: sanitizePtpText(dto.notes, MANAGER_PAYMENT_PROMISES_LIMITS.NOTES_MAX) ?? null, businessDate,
        }, scopedActor);
      });
      return { success: true, message: MANAGER_PAYMENT_PROMISES_MESSAGES.PROMISE_CREATED, data, requestId: resolvePtpRequestId(actor), statusCode: HttpStatus.CREATED };
    });
  }

  /** Updates an open payment promise with calendar-date validation and audit logging. */
  async updatePromise(
    libraryId: string | undefined,
    id: string,
    dto: UpdateManagerPaymentPromiseDto,
    actor: ManagerPtpActorContext = {},
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain>> {
    const validLibraryId = assertPtpUuid(libraryId, 'libraryId');
    const validId = assertPtpUuid(id, 'id');
    const expectedDate = dto.expectedDate ? assertValidPtpDate(dto.expectedDate, 'expectedDate') : undefined;
    const scopedActor: ManagerPtpActorContext = { ...actor, actorBranchId: resolveScopedPtpBranch(undefined, actor) };
    const ds = assertPtpDb(this.dataSource);
    return runPtpOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.updatePromise(em, validLibraryId, validId, {
          expectedDate, promisedAmountMinor: dto.promisedAmountMinor,
          notes: dto.notes !== undefined ? (sanitizePtpText(dto.notes, MANAGER_PAYMENT_PROMISES_LIMITS.NOTES_MAX) ?? null) : undefined,
          businessDate,
        }, scopedActor);
      });
      return { success: true, message: MANAGER_PAYMENT_PROMISES_MESSAGES.PROMISE_UPDATED, data, requestId: resolvePtpRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  /** Marks a payment promise fulfilled atomically inside a transaction with explicit mode. */
  async markPaid(
    libraryId: string | undefined,
    id: string,
    actor: ManagerPtpActorContext = {},
    dto: MarkPaymentPromisePaidDto = {},
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain>> {
    const validLibraryId = assertPtpUuid(libraryId, 'libraryId');
    const validId = assertPtpUuid(id, 'id');
    const mode = normalizePtpPaymentMode(dto.mode);
    const txnId = sanitizePtpText(dto.txnId, MANAGER_PAYMENT_PROMISES_LIMITS.TXN_ID_MAX);
    const requestedDate = dto.paymentDate ? assertValidPtpDate(dto.paymentDate, 'paymentDate') : undefined;
    const scopedActor: ManagerPtpActorContext = { ...actor, actorBranchId: resolveScopedPtpBranch(undefined, actor) };
    const ds = assertPtpDb(this.dataSource);
    return runPtpOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        if (requestedDate && requestedDate > businessDate) {
          throw new ManagerFinancePaymentPromisesValidationException('Payment date cannot be in the future');
        }
        return this.repository.markPaid(em, validLibraryId, validId, requestedDate ?? businessDate, scopedActor, { mode, txnId });
      });
      return { success: true, message: MANAGER_PAYMENT_PROMISES_MESSAGES.PROMISE_FULFILLED, data, requestId: resolvePtpRequestId(actor), statusCode: HttpStatus.OK };
    });
  }
}
