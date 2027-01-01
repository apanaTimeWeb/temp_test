// RESPONSIBILITY: Service orchestrating security deposits reads, bounded formula-safe CSV export, deduct, and refund.
// FLOW: controllers -> ManagerFinanceSecurityDepositsService -> read/write repositories -> ApiSuccess envelope

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_SECURITY_DEPOSITS_LIMITS,
  MANAGER_SECURITY_DEPOSITS_MESSAGES,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';
import {
  ManagerFinanceSecurityDepositsNotFoundException,
  ManagerFinanceSecurityDepositsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-exceptions/manager-finance-security-deposits.exceptions.js';
import { ManagerFinanceSecurityDepositsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-read.repository.js';
import { ManagerFinanceSecurityDepositsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits.repository.js';
import {
  assertDepositsDb,
  assertDepositsUuid,
  escapeDepositsCsvCell,
  normalizeDepositRefundMode,
  normalizeDepositStatusFilter,
  resolveDepositsRequestId,
  resolveScopedDepositsBranch,
  runDepositsOp,
  sanitizeDepositsText,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-services/manager-finance-security-deposits-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceSecurityDepositDomain } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-domain/manager-finance-security-deposits.domain.js';
import type {
  CreateManagerSecurityDepositDto,
  DeductManagerSecurityDepositDto,
  ManagerSecurityDepositsQueryDto,
  RefundManagerSecurityDepositDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-dto/manager-finance-security-deposits.dto.js';
import type { ManagerDepositActorContext, ManagerDepositMemberOption } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-types/manager-finance-security-deposits.types.js';

@Injectable()
export class ManagerFinanceSecurityDepositsService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepo: ManagerFinanceSecurityDepositsReadRepository,
    private readonly repository: ManagerFinanceSecurityDepositsRepository,
  ) {}

  /** Lists security deposits within tenant and branch scope with canonical PaginationMeta. */
  async listDeposits(
    libraryId: string | undefined,
    query: ManagerSecurityDepositsQueryDto,
    actor: ManagerDepositActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain[]>> {
    const validLibraryId = assertDepositsUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedDepositsBranch(query.branchId, actor);
    const status = normalizeDepositStatusFilter(query.status);
    const ds = assertDepositsDb(this.dataSource);
    return runDepositsOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceSecurityDepositsNotFoundException('Branch not found');
      }
      const res = await this.readRepo.listDeposits(ds.manager, validLibraryId, {
        branchId: scopedBranchId, status,
        search: sanitizeDepositsText(query.search, MANAGER_SECURITY_DEPOSITS_LIMITS.SEARCH_MAX),
        page: query.page, limit: query.limit,
      });
      return {
        success: true, message: MANAGER_SECURITY_DEPOSITS_MESSAGES.DEPOSITS_LISTED, data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolveDepositsRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  /** Exports bounded multi-page formula-safe CSV using tenant library business date. */
  async exportCsv(
    libraryId: string | undefined,
    query: ManagerSecurityDepositsQueryDto,
    actor: ManagerDepositActorContext = {},
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = assertDepositsUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedDepositsBranch(query.branchId, actor);
    const status = normalizeDepositStatusFilter(query.status);
    const search = sanitizeDepositsText(query.search, MANAGER_SECURITY_DEPOSITS_LIMITS.SEARCH_MAX);
    const ds = assertDepositsDb(this.dataSource);
    return runDepositsOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceSecurityDepositsNotFoundException('Branch not found');
      }
      const businessDate = await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const collected: ManagerFinanceSecurityDepositDomain[] = [];
      let page = 1;
      while (collected.length < MANAGER_SECURITY_DEPOSITS_LIMITS.EXPORT_MAX_ROWS) {
        const chunk = await this.readRepo.listDeposits(ds.manager, validLibraryId, {
          branchId: scopedBranchId, status, search, page, limit: MANAGER_SECURITY_DEPOSITS_LIMITS.LIST_LIMIT_MAX,
        });
        collected.push(...chunk.items);
        if (chunk.items.length < MANAGER_SECURITY_DEPOSITS_LIMITS.LIST_LIMIT_MAX || collected.length >= chunk.total) break;
        page += 1;
      }
      const rows = collected.slice(0, MANAGER_SECURITY_DEPOSITS_LIMITS.EXPORT_MAX_ROWS);
      const toMajor = (minor: number | bigint, currency = 'INR') => {
        const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
        let digits = 2;
        try { digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2; } catch { digits = 2; }
        const val = typeof minor === 'bigint' ? minor : BigInt(Math.trunc(Number(minor) || 0));
        const factor = 10n ** BigInt(digits);
        const abs = val < 0n ? -val : val;
        return digits === 0 ? `${val < 0n ? '-' : ''}${abs}` : `${val < 0n ? '-' : ''}${abs / factor}.${String(abs % factor).padStart(digits, '0')}`;
      };
      const header = ['Smart ID', 'Name', 'Deposit', 'Deduction', 'Refundable', 'Currency', 'Seat', 'Status'].join(',');
      const lines = rows.map((r) => {
        const cur = r.currency ?? 'INR';
        return [
          escapeDepositsCsvCell(r.smartId), escapeDepositsCsvCell(r.studentName),
          toMajor(r.depositAmountMinor, cur), toMajor(r.deductionAmountMinor, cur), toMajor(r.refundableMinor, cur),
          escapeDepositsCsvCell(cur), escapeDepositsCsvCell(r.seatCode ?? ''), escapeDepositsCsvCell(r.status),
        ].join(',');
      });
      return {
        success: true, message: MANAGER_SECURITY_DEPOSITS_MESSAGES.DEPOSITS_EXPORTED,
        data: { filename: `manager-security-deposits-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: rows.length },
        requestId: resolveDepositsRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  /** Lists active branch-scoped members for the standalone Collect Deposit picker. */
  async listMemberOptions(
    libraryId: string | undefined,
    search: string | undefined,
    branchId: string | undefined,
    actor: ManagerDepositActorContext = {},
  ): Promise<ApiSuccess<ManagerDepositMemberOption[]>> {
    const validLibraryId = assertDepositsUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedDepositsBranch(branchId, actor);
    const ds = assertDepositsDb(this.dataSource);
    return runDepositsOp(async () => ({
      success: true,
      message: MANAGER_SECURITY_DEPOSITS_MESSAGES.DEPOSITS_LISTED,
      data: await this.readRepo.listMemberOptions(ds.manager, validLibraryId, sanitizeDepositsText(search, MANAGER_SECURITY_DEPOSITS_LIMITS.SEARCH_MAX), scopedBranchId),
      requestId: resolveDepositsRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }

  /** Collects a new HELD security deposit atomically with balanced ledger, audit, and outbox. */
  async createDeposit(
    libraryId: string | undefined,
    dto: CreateManagerSecurityDepositDto,
    actor: ManagerDepositActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain>> {
    const validLibraryId = assertDepositsUuid(libraryId, 'libraryId');
    const validMemberId = assertDepositsUuid(dto.memberId, 'memberId');
    const mode = normalizeDepositRefundMode(dto.mode);
    const scopedActor: ManagerDepositActorContext = { ...actor, actorBranchId: resolveScopedDepositsBranch(undefined, actor) };
    const ds = assertDepositsDb(this.dataSource);
    return runDepositsOp(async () => {
      const data = await ds.transaction(async (em) => {
        const tenantToday = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        if (dto.collectedDate && dto.collectedDate > tenantToday) {
          throw new ManagerFinanceSecurityDepositsValidationException('Collection date cannot be in the future');
        }
        return this.repository.createDeposit(em, validLibraryId, {
          memberId: validMemberId,
          depositAmountMinor: dto.depositAmountMinor,
          mode,
          collectedDate: dto.collectedDate ?? tenantToday,
          seatCode: sanitizeDepositsText(dto.seatCode, 32),
        }, scopedActor);
      });
      return { success: true, message: MANAGER_SECURITY_DEPOSITS_MESSAGES.DEPOSIT_CREATED, data, requestId: resolveDepositsRequestId(actor), statusCode: HttpStatus.CREATED };
    });
  }

  /** Records a deduction inside a transaction with sanitized reason, business date, ledger, and audit logging. */
  async deductDeposit(
    libraryId: string | undefined,
    id: string,
    dto: DeductManagerSecurityDepositDto,
    actor: ManagerDepositActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain>> {
    const validLibraryId = assertDepositsUuid(libraryId, 'libraryId');
    const validId = assertDepositsUuid(id, 'id');
    const reason = sanitizeDepositsText(dto.reason, MANAGER_SECURITY_DEPOSITS_LIMITS.REASON_MAX);
    if (!reason) throw new ManagerFinanceSecurityDepositsValidationException('Valid deduction reason is required');
    const scopedActor: ManagerDepositActorContext = { ...actor, actorBranchId: resolveScopedDepositsBranch(undefined, actor) };
    const ds = assertDepositsDb(this.dataSource);
    return runDepositsOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.deductDeposit(em, validLibraryId, validId, { deductionAmountMinor: dto.deductionAmountMinor, reason, businessDate }, scopedActor);
      });
      return { success: true, message: MANAGER_SECURITY_DEPOSITS_MESSAGES.DEPOSIT_DEDUCTED, data, requestId: resolveDepositsRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  /** Refunds remaining deposit balance atomically with optional damage deduction and transaction_utr reference. */
  async refundDeposit(
    libraryId: string | undefined,
    id: string,
    dto: RefundManagerSecurityDepositDto,
    actor: ManagerDepositActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain>> {
    const validLibraryId = assertDepositsUuid(libraryId, 'libraryId');
    const validId = assertDepositsUuid(id, 'id');
    const mode = normalizeDepositRefundMode(dto.mode);
    const reason = sanitizeDepositsText(dto.reason, MANAGER_SECURITY_DEPOSITS_LIMITS.REASON_MAX) ?? 'Security deposit refund';
    const referenceId = sanitizeDepositsText(dto.referenceId, 120);
    const deductionReason = sanitizeDepositsText(dto.deductionReason, MANAGER_SECURITY_DEPOSITS_LIMITS.REASON_MAX);
    const scopedActor: ManagerDepositActorContext = { ...actor, actorBranchId: resolveScopedDepositsBranch(undefined, actor) };
    const ds = assertDepositsDb(this.dataSource);
    return runDepositsOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.refundDeposit(em, validLibraryId, validId, {
          mode, reason, businessDate, referenceId,
          deductionAmountMinor: dto.deductionAmountMinor,
          deductionReason,
        }, scopedActor);
      });
      return { success: true, message: MANAGER_SECURITY_DEPOSITS_MESSAGES.DEPOSIT_REFUNDED, data, requestId: resolveDepositsRequestId(actor), statusCode: HttpStatus.OK };
    });
  }
}
