// RESPONSIBILITY: Service orchestrating manager fines listing, bounded formula-safe CSV export, waive, and collection.
// FLOW: controllers -> ManagerFinanceFinesPaymentsService -> read/write repositories -> ApiSuccess envelope

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_FINES_PAYMENTS_LIMITS,
  MANAGER_FINES_PAYMENTS_MESSAGES,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';
import {
  ManagerFinanceFinesPaymentsNotFoundException,
  ManagerFinanceFinesPaymentsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-exceptions/manager-finance-fines-payments.exceptions.js';
import {
  queryManagerFinesKpis,
  type ManagerFinesKpisResult,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-kpi.helper.js';
import {
  ManagerFinanceFinesPaymentsReadRepository,
  type ManagerPaymentLedgerRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-read.repository.js';
import { ManagerFinanceFinesPaymentsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments.repository.js';
import {
  assertFinesDb,
  assertFinesUuid,
  escapeFinesCsvCell,
  normalizeFinePaymentMode,
  normalizeFineStatusFilter,
  normalizeFineTypeFilter,
  resolveFinesRequestId,
  resolveScopedFinesBranch,
  runFinesOp,
  sanitizeFinesText,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-services/manager-finance-fines-payments-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceFineDomain } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-domain/manager-finance-fines-payments.domain.js';
import type {
  CollectManagerFineDto,
  CreateManagerFineDto,
  ManagerFinesPaymentsQueryDto,
  SetManagerFineRenewalFlagDto,
  WaiveManagerFineDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-dto/manager-finance-fines-payments.dto.js';
import type { ManagerFinesActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-types/manager-finance-fines-payments.types.js';

@Injectable()
export class ManagerFinanceFinesPaymentsService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepo: ManagerFinanceFinesPaymentsReadRepository,
    private readonly repository: ManagerFinanceFinesPaymentsRepository,
  ) {}

  /** Lists fines within tenant and branch scope with canonical PaginationMeta. */
  async listFines(
    libraryId: string | undefined,
    query: ManagerFinesPaymentsQueryDto,
    actor: ManagerFinesActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceFineDomain[]>> {
    const validLibraryId = assertFinesUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedFinesBranch(query.branchId, actor);
    const status = normalizeFineStatusFilter(query.status);
    const fineType = normalizeFineTypeFilter(query.fineType);
    const ds = assertFinesDb(this.dataSource);

    return runFinesOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceFinesPaymentsNotFoundException('Branch not found');
      }
      const businessDate = query.timeHorizon && query.timeHorizon !== 'all'
        ? await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId)
        : undefined;
      const res = await this.readRepo.listFines(ds.manager, validLibraryId, {
        branchId: scopedBranchId,
        status,
        fineType,
        timeHorizon: query.timeHorizon,
        fromDate: query.fromDate,
        toDate: query.toDate,
        businessDate,
        search: sanitizeFinesText(query.search, MANAGER_FINES_PAYMENTS_LIMITS.SEARCH_MAX),
        page: query.page,
        limit: query.limit,
      });
      return {
        success: true,
        message: MANAGER_FINES_PAYMENTS_MESSAGES.FINES_LISTED,
        data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolveFinesRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  /** Returns full-scope, time-horizon-aware KPIs (BigInt minor units) and tab counts from PostgreSQL. */
  async getKpis(
    libraryId: string | undefined,
    query: ManagerFinesPaymentsQueryDto,
    actor: ManagerFinesActorContext = {},
  ): Promise<ApiSuccess<ManagerFinesKpisResult>> {
    const validLibraryId = assertFinesUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedFinesBranch(query.branchId, actor);
    const search = sanitizeFinesText(query.search, MANAGER_FINES_PAYMENTS_LIMITS.SEARCH_MAX);
    const ds = assertFinesDb(this.dataSource);
    return runFinesOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceFinesPaymentsNotFoundException('Branch not found');
      }
      const businessDate = await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const data = await queryManagerFinesKpis(ds.manager, validLibraryId, {
        branchId: scopedBranchId,
        timeHorizon: query.timeHorizon,
        fromDate: query.fromDate,
        toDate: query.toDate,
        search,
        businessDate,
      });
      return {
        success: true,
        message: MANAGER_FINES_PAYMENTS_MESSAGES.FINES_LISTED,
        data,
        requestId: resolveFinesRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  /** Lists paginated admin_payments receipts for the Payments & Receipts tabs (branch-scoped). */
  async listPaymentsLedger(
    libraryId: string | undefined,
    query: ManagerFinesPaymentsQueryDto,
    actor: ManagerFinesActorContext = {},
  ): Promise<ApiSuccess<ManagerPaymentLedgerRow[]>> {
    const validLibraryId = assertFinesUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedFinesBranch(query.branchId, actor);
    const ds = assertFinesDb(this.dataSource);
    return runFinesOp(async () => {
      const businessDate = query.timeHorizon && query.timeHorizon !== 'all'
        ? await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId)
        : undefined;
      const res = await this.readRepo.listPaymentsLedger(ds.manager, validLibraryId, {
        branchId: scopedBranchId,
        timeHorizon: query.timeHorizon,
        fromDate: query.fromDate,
        toDate: query.toDate,
        businessDate,
        search: sanitizeFinesText(query.search, MANAGER_FINES_PAYMENTS_LIMITS.SEARCH_MAX),
        page: query.page,
        limit: query.limit,
      });
      return {
        success: true,
        message: MANAGER_FINES_PAYMENTS_MESSAGES.FINES_LISTED,
        data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolveFinesRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  /** Exports bounded multi-page formula-safe CSV using tenant library business date. */
  async exportCsv(
    libraryId: string | undefined,
    query: ManagerFinesPaymentsQueryDto,
    actor: ManagerFinesActorContext = {},
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = assertFinesUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedFinesBranch(query.branchId, actor);
    const status = normalizeFineStatusFilter(query.status);
    const fineType = normalizeFineTypeFilter(query.fineType);
    const search = sanitizeFinesText(query.search, MANAGER_FINES_PAYMENTS_LIMITS.SEARCH_MAX);
    const ds = assertFinesDb(this.dataSource);

    return runFinesOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceFinesPaymentsNotFoundException('Branch not found');
      }
      const businessDate = await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const formatMinorMajor = (minor: number | bigint, currency = 'INR') => {
        const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
        let digits = 2;
        try { digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2; } catch { digits = 2; }
        const val = typeof minor === 'bigint' ? minor : BigInt(Math.trunc(Number.isFinite(minor) ? minor : 0));
        const factor = 10n ** BigInt(digits);
        const abs = val < 0n ? -val : val;
        return digits === 0 ? `${val < 0n ? '-' : ''}${abs.toString()}` : `${val < 0n ? '-' : ''}${(abs / factor).toString()}.${String(abs % factor).padStart(digits, '0')}`;
      };
      if (query.kind === 'payments') {
        const collected: ManagerPaymentLedgerRow[] = [];
        let page = 1;
        while (collected.length < MANAGER_FINES_PAYMENTS_LIMITS.EXPORT_MAX_ROWS) {
          const chunk = await this.readRepo.listPaymentsLedger(ds.manager, validLibraryId, {
            branchId: scopedBranchId,
            search,
            timeHorizon: query.timeHorizon,
            fromDate: query.fromDate,
            toDate: query.toDate,
            businessDate,
            page,
            limit: MANAGER_FINES_PAYMENTS_LIMITS.LIST_LIMIT_MAX,
          });
          collected.push(...chunk.items);
          if (chunk.items.length < MANAGER_FINES_PAYMENTS_LIMITS.LIST_LIMIT_MAX || collected.length >= chunk.total) break;
          page += 1;
        }
        const rows = collected.slice(0, MANAGER_FINES_PAYMENTS_LIMITS.EXPORT_MAX_ROWS);
        const header = ['Receipt Number', 'Transaction ID', 'Member', 'Smart ID', 'Amount (INR)', 'Late Fee (INR)', 'Currency', 'Mode', 'Status', 'Payment Date', 'Collected By', 'Remark'].join(',');
        const lines = rows.map((r) => [
          escapeFinesCsvCell(r.receiptNumber), escapeFinesCsvCell(r.txnId ?? ''), escapeFinesCsvCell(r.memberName),
          escapeFinesCsvCell(r.smartId ?? ''), formatMinorMajor(r.amountMinor, r.currency), formatMinorMajor(r.lateFeeMinor, r.currency),
          escapeFinesCsvCell(r.currency), escapeFinesCsvCell(r.mode), escapeFinesCsvCell(r.status),
          escapeFinesCsvCell(r.paymentDate), escapeFinesCsvCell(r.receivedBy ?? ''), escapeFinesCsvCell(r.remark ?? ''),
        ].join(','));
        return {
          success: true,
          message: MANAGER_FINES_PAYMENTS_MESSAGES.FINES_EXPORTED,
          data: { filename: `manager-payments-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: rows.length },
          requestId: resolveFinesRequestId(actor),
          statusCode: HttpStatus.OK,
        };
      }
      const collected: ManagerFinanceFineDomain[] = [];
      let page = 1;
      while (collected.length < MANAGER_FINES_PAYMENTS_LIMITS.EXPORT_MAX_ROWS) {
        const chunk = await this.readRepo.listFines(ds.manager, validLibraryId, {
          branchId: scopedBranchId,
          status,
          fineType,
          timeHorizon: query.timeHorizon,
          fromDate: query.fromDate,
          toDate: query.toDate,
          businessDate,
          search,
          page,
          limit: MANAGER_FINES_PAYMENTS_LIMITS.LIST_LIMIT_MAX,
        });
        collected.push(...chunk.items);
        if (chunk.items.length < MANAGER_FINES_PAYMENTS_LIMITS.LIST_LIMIT_MAX || collected.length >= chunk.total) break;
        page += 1;
      }
      const rows = collected.slice(0, MANAGER_FINES_PAYMENTS_LIMITS.EXPORT_MAX_ROWS);
      const header = ['Smart ID', 'Name', 'Fine Type', 'Amount (INR)', 'Paid (INR)', 'Waived (INR)', 'Remaining (INR)', 'Days Overdue', 'Due Date', 'Status'].join(',');
      const lines = rows.map((r) => {
        const remaining = Math.max(0, r.amountMinor - r.paidMinor - r.waivedMinor);
        return [
          escapeFinesCsvCell(r.smartId), escapeFinesCsvCell(r.studentName), escapeFinesCsvCell(r.fineType),
          formatMinorMajor(r.amountMinor, r.currency), formatMinorMajor(r.paidMinor, r.currency), formatMinorMajor(r.waivedMinor, r.currency), formatMinorMajor(remaining, r.currency),
          String(r.daysOverdue), escapeFinesCsvCell(r.dueDate ?? ''), escapeFinesCsvCell(r.status),
        ].join(',');
      });
      return {
        success: true,
        message: MANAGER_FINES_PAYMENTS_MESSAGES.FINES_EXPORTED,
        data: { filename: `manager-fines-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: rows.length },
        requestId: resolveFinesRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  /** Lists branch members eligible for issuing a manual fine. */
  async listMemberCandidates(
    libraryId: string | undefined,
    query: ManagerFinesPaymentsQueryDto,
    actor: ManagerFinesActorContext = {},
  ): Promise<ApiSuccess<Array<{ id: string; name: string; smartId: string; status: string }>>> {
    const validLibraryId = assertFinesUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedFinesBranch(query.branchId, actor);
    const search = sanitizeFinesText(query.search, MANAGER_FINES_PAYMENTS_LIMITS.SEARCH_MAX);
    const ds = assertFinesDb(this.dataSource);
    return runFinesOp(async () => ({
      success: true,
      message: MANAGER_FINES_PAYMENTS_MESSAGES.FINES_LISTED,
      data: await this.readRepo.listMemberCandidates(ds.manager, validLibraryId, scopedBranchId, search),
      requestId: resolveFinesRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }

  /** Issues a new manual fine inside a PostgreSQL transaction with audit trail. */
  async createFine(
    libraryId: string | undefined,
    dto: CreateManagerFineDto,
    actor: ManagerFinesActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    const validLibraryId = assertFinesUuid(libraryId, 'libraryId');
    const validMemberId = assertFinesUuid(dto.memberId, 'memberId');
    const scopedActor: ManagerFinesActorContext = {
      ...actor,
      actorBranchId: actor.actorBranchId ? assertFinesUuid(actor.actorBranchId, 'actorBranchId') : undefined,
    };
    const ds = assertFinesDb(this.dataSource);
    return runFinesOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.createFine(
          em, validLibraryId,
          {
            memberId: validMemberId,
            fineType: dto.fineType,
            amountMinor: dto.amountMinor,
            dueDate: dto.dueDate ?? businessDate,
            daysOverdue: dto.daysOverdue ?? 0,
            reason: sanitizeFinesText(dto.reason, MANAGER_FINES_PAYMENTS_LIMITS.WAIVE_REASON_MAX),
          },
          scopedActor,
        );
      });
      return {
        success: true,
        message: MANAGER_FINES_PAYMENTS_MESSAGES.FINE_CREATED,
        data,
        requestId: resolveFinesRequestId(actor),
        statusCode: HttpStatus.CREATED,
      };
    });
  }

  /** Waives a fine inside a PostgreSQL transaction with audit trail. */
  async waiveFine(
    libraryId: string | undefined,
    id: string,
    dto: WaiveManagerFineDto,
    actor: ManagerFinesActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    const validLibraryId = assertFinesUuid(libraryId, 'libraryId');
    const validId = assertFinesUuid(id, 'id');
    const reason = sanitizeFinesText(dto.reason, MANAGER_FINES_PAYMENTS_LIMITS.WAIVE_REASON_MAX);
    if (!reason) throw new ManagerFinanceFinesPaymentsValidationException('Valid waiver reason is required');
    const scopedActor: ManagerFinesActorContext = {
      ...actor,
      actorBranchId: actor.actorBranchId ? assertFinesUuid(actor.actorBranchId, 'actorBranchId') : undefined,
    };
    const ds = assertFinesDb(this.dataSource);

    return runFinesOp(async () => ({
      success: true,
      message: MANAGER_FINES_PAYMENTS_MESSAGES.FINE_WAIVED,
      data: await ds.transaction((em) =>
        this.repository.waiveFine(em, validLibraryId, validId, { waiveAmountMinor: dto.waiveAmountMinor, reason }, scopedActor),
      ),
      requestId: resolveFinesRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }

  /** Persists add_to_renewal flag on an open fine. */
  async setAddToRenewal(
    libraryId: string | undefined,
    id: string,
    dto: SetManagerFineRenewalFlagDto,
    actor: ManagerFinesActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    const validLibraryId = assertFinesUuid(libraryId, 'libraryId');
    const validId = assertFinesUuid(id, 'id');
    const scopedActor: ManagerFinesActorContext = {
      ...actor,
      actorBranchId: actor.actorBranchId ? assertFinesUuid(actor.actorBranchId, 'actorBranchId') : undefined,
    };
    const ds = assertFinesDb(this.dataSource);
    return runFinesOp(async () => ({
      success: true,
      message: dto.addToRenewal ? 'Fine flagged for next renewal' : 'Fine unflagged from next renewal',
      data: await ds.transaction((em) => this.repository.setAddToRenewal(em, validLibraryId, validId, dto.addToRenewal, scopedActor)),
      requestId: resolveFinesRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }

  /** Collects a fine inside a PostgreSQL transaction using verified JWT actorId for received_by. */
  async collectFine(
    libraryId: string | undefined,
    id: string,
    dto: CollectManagerFineDto,
    actor: ManagerFinesActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    const validLibraryId = assertFinesUuid(libraryId, 'libraryId');
    const validId = assertFinesUuid(id, 'id');
    const mode = normalizeFinePaymentMode(dto.mode);
    const scopedActor: ManagerFinesActorContext = {
      ...actor,
      actorBranchId: actor.actorBranchId ? assertFinesUuid(actor.actorBranchId, 'actorBranchId') : undefined,
    };
    const receivedBy =
      sanitizeFinesText(actor.actorId, MANAGER_FINES_PAYMENTS_LIMITS.RECEIVED_BY_MAX) ?? 'SYSTEM';
    const ds = assertFinesDb(this.dataSource);

    return runFinesOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.collectFine(
          em, validLibraryId, validId,
          {
            mode, amountPaidMinor: dto.amountPaidMinor,
            txnId: sanitizeFinesText(dto.txnId, MANAGER_FINES_PAYMENTS_LIMITS.TXN_ID_MAX),
            receivedBy, remark: sanitizeFinesText(dto.remark, MANAGER_FINES_PAYMENTS_LIMITS.REMARK_MAX) ?? 'Fine collection',
            businessDate,
          },
          scopedActor,
        );
      });
      return {
        success: true,
        message: MANAGER_FINES_PAYMENTS_MESSAGES.FINE_COLLECTED,
        data,
        requestId: resolveFinesRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }
}
