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
import { ManagerFinanceFinesPaymentsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-read.repository.js';
import { ManagerFinanceFinesPaymentsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments.repository.js';
import {
  assertFinesDb,
  assertFinesUuid,
  escapeFinesCsvCell,
  normalizeFinePaymentMode,
  normalizeFineStatusFilter,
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
  ManagerFinesPaymentsQueryDto,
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
    const ds = assertFinesDb(this.dataSource);

    return runFinesOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceFinesPaymentsNotFoundException('Branch not found');
      }
      const res = await this.readRepo.listFines(ds.manager, validLibraryId, {
        branchId: scopedBranchId,
        status,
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

  /** Lists all real admin_payments receipts for the Payments & Receipts tabs (branch-scoped). */
  async listPaymentsLedger(
    libraryId: string | undefined,
    query: ManagerFinesPaymentsQueryDto,
    actor: ManagerFinesActorContext = {},
  ): Promise<ApiSuccess<Array<{ id: string; receiptNumber: string; txnId: string | null; memberName: string; smartId: string | null; phone: string | null; amountMinor: number; lateFeeMinor: number; mode: string; status: string; paymentDate: string; receivedBy: string | null; remark: string | null }>>> {
    const validLibraryId = assertFinesUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedFinesBranch(query.branchId, actor);
    const ds = assertFinesDb(this.dataSource);
    return runFinesOp(async () => {
      const items = await this.readRepo.listPaymentsLedger(ds.manager, validLibraryId, {
        branchId: scopedBranchId,
        search: sanitizeFinesText(query.search, MANAGER_FINES_PAYMENTS_LIMITS.SEARCH_MAX),
        limit: query.limit,
      });
      return {
        success: true,
        message: MANAGER_FINES_PAYMENTS_MESSAGES.FINES_LISTED,
        data: items,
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
    const search = sanitizeFinesText(query.search, MANAGER_FINES_PAYMENTS_LIMITS.SEARCH_MAX);
    const ds = assertFinesDb(this.dataSource);

    return runFinesOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceFinesPaymentsNotFoundException('Branch not found');
      }
      const businessDate = await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const collected: ManagerFinanceFineDomain[] = [];
      let page = 1;
      while (collected.length < MANAGER_FINES_PAYMENTS_LIMITS.EXPORT_MAX_ROWS) {
        const chunk = await this.readRepo.listFines(ds.manager, validLibraryId, {
          branchId: scopedBranchId, status, search, page, limit: MANAGER_FINES_PAYMENTS_LIMITS.LIST_LIMIT_MAX,
        });
        collected.push(...chunk.items);
        if (chunk.items.length < MANAGER_FINES_PAYMENTS_LIMITS.LIST_LIMIT_MAX || collected.length >= chunk.total) break;
        page += 1;
      }
      const rows = collected.slice(0, MANAGER_FINES_PAYMENTS_LIMITS.EXPORT_MAX_ROWS);
      const formatInrMajor = (minor: number | bigint) => {
        const val = BigInt(Math.trunc(Number(minor) || 0));
        const abs = val < 0n ? -val : val;
        const rupees = abs / 100n;
        const paise = String(abs % 100n).padStart(2, '0');
        return `${val < 0n ? '-' : ''}${rupees.toString()}.${paise}`;
      };
      const header = ['Smart ID', 'Name', 'Fine Type', 'Amount (INR)', 'Waived (INR)', 'Days Overdue', 'Due Date', 'Status'].join(',');
      const lines = rows.map((r) => [
        escapeFinesCsvCell(r.smartId), escapeFinesCsvCell(r.studentName), escapeFinesCsvCell(r.fineType),
        formatInrMajor(r.amountMinor), formatInrMajor(r.waivedMinor), String(r.daysOverdue),
        escapeFinesCsvCell(r.dueDate ?? ''), escapeFinesCsvCell(r.status),
      ].join(','));
      return {
        success: true,
        message: MANAGER_FINES_PAYMENTS_MESSAGES.FINES_EXPORTED,
        data: { filename: `manager-fines-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: rows.length },
        requestId: resolveFinesRequestId(actor),
        statusCode: HttpStatus.OK,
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
      sanitizeFinesText(actor.actorId, MANAGER_FINES_PAYMENTS_LIMITS.RECEIVED_BY_MAX) ??
      sanitizeFinesText(dto.receivedBy, MANAGER_FINES_PAYMENTS_LIMITS.RECEIVED_BY_MAX) ??
      'Manager';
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
