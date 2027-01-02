// RESPONSIBILITY: Service orchestrating membership renewals, bounded formula-safe CSV export, reminders, and seat release.
// FLOW: controllers -> ManagerFinanceRenewalsService -> read/write repositories -> ApiSuccess envelope

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_RENEWALS_LIMITS,
  MANAGER_RENEWALS_MESSAGES,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import { ManagerFinanceRenewalsNotFoundException } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';
import {
  dispatchRenewalsBulkNotifyTx,
  type RenewalBulkNotifyResult,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-bulk-notify.helper.js';
import {
  importRenewalsCsvTx,
  type RenewalCsvImportResult,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-csv-import.helper.js';
import { parseRenewalsCsvBuffer } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-csv-parse.helper.js';
import { ManagerFinanceRenewalsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-read.repository.js';
import { ManagerFinanceRenewalsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals.repository.js';
import {
  assertRenewalsDb,
  assertRenewalsUuid,
  assertValidRenewalDateRange,
  escapeRenewalsCsvCell,
  normalizeRenewalFilter,
  normalizeRenewalPaymentMode,
  resolveRenewalsRequestId,
  resolveScopedRenewalsBranch,
  runRenewalsOp,
  sanitizeRenewalsText,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-services/manager-finance-renewals-guard.helper.js';
import { queryActiveBranchShifts, type ActiveBranchShiftItem } from '@/core/utils/branch-shifts.utils.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerFinanceRenewalReleaseSeatResultDomain,
  ManagerFinanceRenewalResultDomain,
  ManagerFinanceRenewalRowDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import type {
  BulkNotifyManagerRenewalsDto,
  ManagerFinanceRenewalsListQueryDto,
  RenewManagerMemberDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-dto/manager-finance-renewals.dto.js';
import type { ManagerRenewalsActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

@Injectable()
export class ManagerFinanceRenewalsService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepo: ManagerFinanceRenewalsReadRepository,
    private readonly repository: ManagerFinanceRenewalsRepository,
  ) {}

  /** Lists expiring and overdue memberships within tenant/branch scope with canonical PaginationMeta. */
  async listRenewals(
    libraryId: string | undefined,
    query: ManagerFinanceRenewalsListQueryDto,
    actor: ManagerRenewalsActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceRenewalRowDomain[]>> {
    const validLibraryId = assertRenewalsUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedRenewalsBranch(query.branchId, actor);
    const filter = normalizeRenewalFilter(query.filter);
    assertValidRenewalDateRange(query.dateFrom, query.dateTo);
    const ds = assertRenewalsDb(this.dataSource);
    return runRenewalsOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceRenewalsNotFoundException('Branch not found');
      }
      const businessDate = await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const res = await this.readRepo.listRenewals(ds.manager, validLibraryId, {
        branchId: scopedBranchId, filter, daysAhead: query.daysAhead ?? MANAGER_RENEWALS_LIMITS.DAYS_AHEAD_DEFAULT,
        search: sanitizeRenewalsText(query.search, MANAGER_RENEWALS_LIMITS.SEARCH_MAX),
        plan: sanitizeRenewalsText(query.plan, 120), shift: sanitizeRenewalsText(query.shift, 255),
        due: query.due, dateFrom: query.dateFrom, dateTo: query.dateTo,
        page: query.page, limit: query.limit, businessDate,
      });
      return {
        success: true, message: MANAGER_RENEWALS_MESSAGES.RENEWALS_LISTED, data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolveRenewalsRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  /** Exports bounded multi-page formula-safe CSV using tenant library business date. */
  async exportCsv(
    libraryId: string | undefined,
    query: ManagerFinanceRenewalsListQueryDto,
    actor: ManagerRenewalsActorContext = {},
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = assertRenewalsUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedRenewalsBranch(query.branchId, actor);
    const filter = normalizeRenewalFilter(query.filter);
    const search = sanitizeRenewalsText(query.search, MANAGER_RENEWALS_LIMITS.SEARCH_MAX);
    const plan = sanitizeRenewalsText(query.plan, 120);
    const shift = sanitizeRenewalsText(query.shift, 255);
    const due = query.due;
    const dateFrom = query.dateFrom;
    const dateTo = query.dateTo;
    assertValidRenewalDateRange(dateFrom, dateTo);
    const daysAhead = query.daysAhead ?? MANAGER_RENEWALS_LIMITS.DAYS_AHEAD_DEFAULT;
    const ds = assertRenewalsDb(this.dataSource);
    return runRenewalsOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceRenewalsNotFoundException('Branch not found');
      }
      const businessDate = await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const collected: ManagerFinanceRenewalRowDomain[] = [];
      let page = 1;
      while (collected.length < MANAGER_RENEWALS_LIMITS.EXPORT_MAX_ROWS) {
        const chunk = await this.readRepo.listRenewals(ds.manager, validLibraryId, {
          branchId: scopedBranchId, filter, search, plan, shift, due, dateFrom, dateTo, daysAhead, page, limit: MANAGER_RENEWALS_LIMITS.LIST_LIMIT_MAX, businessDate,
        });
        collected.push(...chunk.items);
        if (chunk.items.length < MANAGER_RENEWALS_LIMITS.LIST_LIMIT_MAX || collected.length >= chunk.total) break;
        page += 1;
      }
      const rows = collected.slice(0, MANAGER_RENEWALS_LIMITS.EXPORT_MAX_ROWS);
      const header = ['Smart ID', 'Name', 'Phone', 'Plan', 'Shift', 'Seat', 'Expiry Date', 'Days Left', 'Status'].join(',');
      const lines = rows.map((r) => [
        escapeRenewalsCsvCell(r.smartId), escapeRenewalsCsvCell(r.name), escapeRenewalsCsvCell(r.phone),
        escapeRenewalsCsvCell(r.planName), escapeRenewalsCsvCell(r.shiftName), escapeRenewalsCsvCell(r.seatCode),
        escapeRenewalsCsvCell(r.expiryDate), String(r.daysLeft), escapeRenewalsCsvCell(r.status),
      ].join(','));
      return {
        success: true, message: MANAGER_RENEWALS_MESSAGES.RENEWALS_EXPORTED,
        data: { filename: `manager-renewals-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: rows.length },
        requestId: resolveRenewalsRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  /** Renews a member subscription inside a single PostgreSQL transaction. */
  async renewMember(
    libraryId: string | undefined,
    id: string,
    dto: RenewManagerMemberDto,
    actor: ManagerRenewalsActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceRenewalResultDomain>> {
    const validLibraryId = assertRenewalsUuid(libraryId, 'libraryId');
    const validId = assertRenewalsUuid(id, 'id');
    const validPlanId = dto.planId ? assertRenewalsUuid(dto.planId, 'planId') : undefined;
    const paymentMode = normalizeRenewalPaymentMode(dto.paymentMode);
    const scopedActor: ManagerRenewalsActorContext = { ...actor, actorBranchId: resolveScopedRenewalsBranch(undefined, actor) };
    const ds = assertRenewalsDb(this.dataSource);
    return runRenewalsOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.renewMember(em, validLibraryId, validId, {
          planId: dto.manualMode ? undefined : validPlanId,
          manualMode: dto.manualMode === true,
          durationDays: dto.durationDays,
          amountPaidMinor: dto.amountPaidMinor, discountMinor: dto.discountMinor ?? 0,
          couponCode: sanitizeRenewalsText(dto.couponCode, 40),
          paymentMode, remark: sanitizeRenewalsText(dto.remark, MANAGER_RENEWALS_LIMITS.REMARK_MAX) ?? 'Membership renewal', businessDate,
          fineIds: dto.fineIds?.length ? dto.fineIds.map((fid) => assertRenewalsUuid(fid, 'fineIds')) : undefined,
        }, scopedActor);
      });
      return { success: true, message: MANAGER_RENEWALS_MESSAGES.MEMBER_RENEWED, data, requestId: resolveRenewalsRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  /** Sends a branch-scoped renewal reminder notification. */
  async sendReminder(libraryId: string | undefined, id: string, actor: ManagerRenewalsActorContext = {}): Promise<ApiSuccess<{ memberId: string; sent: boolean }>> {
    const validLibraryId = assertRenewalsUuid(libraryId, 'libraryId');
    const validId = assertRenewalsUuid(id, 'id');
    const scopedActor: ManagerRenewalsActorContext = { ...actor, actorBranchId: resolveScopedRenewalsBranch(undefined, actor) };
    const ds = assertRenewalsDb(this.dataSource);
    return runRenewalsOp(async () => ({
      success: true, message: MANAGER_RENEWALS_MESSAGES.REMINDER_SENT,
      data: await ds.transaction((em) => this.repository.sendReminder(em, validLibraryId, validId, scopedActor)),
      requestId: resolveRenewalsRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  /** Releases an overdue member's seat atomically using tenant library business date. */
  async releaseSeat(libraryId: string | undefined, id: string, actor: ManagerRenewalsActorContext = {}): Promise<ApiSuccess<ManagerFinanceRenewalReleaseSeatResultDomain>> {
    const validLibraryId = assertRenewalsUuid(libraryId, 'libraryId');
    const validId = assertRenewalsUuid(id, 'id');
    const scopedActor: ManagerRenewalsActorContext = { ...actor, actorBranchId: resolveScopedRenewalsBranch(undefined, actor) };
    const ds = assertRenewalsDb(this.dataSource);
    return runRenewalsOp(async () => ({
      success: true, message: MANAGER_RENEWALS_MESSAGES.SEAT_RELEASED,
      data: await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.releaseSeat(em, validLibraryId, validId, scopedActor, businessDate);
      }),
      requestId: resolveRenewalsRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  /** Auto-releases seats overdue beyond the tenant-date grace window. */
  async autoReleaseSeats(libraryId: string | undefined, actor: ManagerRenewalsActorContext = {}): Promise<ApiSuccess<ManagerFinanceRenewalReleaseSeatResultDomain>> {
    const validLibraryId = assertRenewalsUuid(libraryId, 'libraryId');
    const scopedActor: ManagerRenewalsActorContext = { ...actor, actorBranchId: resolveScopedRenewalsBranch(undefined, actor) };
    const ds = assertRenewalsDb(this.dataSource);
    return runRenewalsOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.autoReleaseSeats(em, validLibraryId, businessDate, scopedActor);
      });
      return { success: true, message: MANAGER_RENEWALS_MESSAGES.SEATS_AUTO_RELEASED, data, requestId: resolveRenewalsRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  /** Imports a bounded CSV file of renewal updates atomically within branch scope. */
  async importCsv(
    libraryId: string | undefined,
    file: { buffer?: Buffer; size?: number } | undefined,
    actor: ManagerRenewalsActorContext = {},
  ): Promise<ApiSuccess<RenewalCsvImportResult>> {
    const validLibraryId = assertRenewalsUuid(libraryId, 'libraryId');
    const scopedActor: ManagerRenewalsActorContext = { ...actor, actorBranchId: resolveScopedRenewalsBranch(undefined, actor) };
    const rows = parseRenewalsCsvBuffer(file?.buffer);
    const ds = assertRenewalsDb(this.dataSource);
    return runRenewalsOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return importRenewalsCsvTx(em, validLibraryId, businessDate, rows, scopedActor);
      });
      return { success: true, message: MANAGER_RENEWALS_MESSAGES.RENEWALS_IMPORTED, data, requestId: resolveRenewalsRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  /** Queues bulk SMS or Email renewal notices into persistent notifications and outbox. */
  async bulkNotify(
    libraryId: string | undefined,
    dto: BulkNotifyManagerRenewalsDto,
    actor: ManagerRenewalsActorContext = {},
  ): Promise<ApiSuccess<RenewalBulkNotifyResult>> {
    const validLibraryId = assertRenewalsUuid(libraryId, 'libraryId');
    const scopedActor: ManagerRenewalsActorContext = { ...actor, actorBranchId: resolveScopedRenewalsBranch(undefined, actor) };
    const ds = assertRenewalsDb(this.dataSource);
    return runRenewalsOp(async () => {
      const data = await ds.transaction((em) =>
        dispatchRenewalsBulkNotifyTx(em, validLibraryId, {
          channel: dto.channel,
          memberIds: dto.memberIds,
          subject: sanitizeRenewalsText(dto.subject, MANAGER_RENEWALS_LIMITS.NOTIF_TITLE_MAX),
          message: sanitizeRenewalsText(dto.message, MANAGER_RENEWALS_LIMITS.NOTIF_BODY_MAX),
        }, scopedActor),
      );
      return { success: true, message: MANAGER_RENEWALS_MESSAGES.BULK_NOTIFY_QUEUED, data, requestId: resolveRenewalsRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  /** Returns the open payable summary of a single fine inside tenant/branch scope. */
  async getLinkedFineSummary(
    libraryId: string | undefined,
    fineId: string,
    actor: ManagerRenewalsActorContext = {},
  ): Promise<ApiSuccess<{ id: string; fineType: string; remainingMinor: number; currency: string; status: string }>> {
    const validLibraryId = assertRenewalsUuid(libraryId, 'libraryId');
    const validFineId = assertRenewalsUuid(fineId, 'fineId');
    const scopedBranchId = resolveScopedRenewalsBranch(undefined, actor);
    const ds = assertRenewalsDb(this.dataSource);
    return runRenewalsOp(async () => {
      const summary = await this.readRepo.getLinkedFineSummary(ds.manager, validLibraryId, validFineId, scopedBranchId);
      if (!summary) throw new ManagerFinanceRenewalsNotFoundException('Linked fine not found');
      return { success: true, message: 'Linked fine loaded', data: summary, requestId: resolveRenewalsRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async listBranchShifts(libraryId: string | undefined, branchId?: string, actor: ManagerRenewalsActorContext = {}): Promise<ApiSuccess<ActiveBranchShiftItem[]>> {
    const validLibraryId = assertRenewalsUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedRenewalsBranch(branchId, actor);
    const ds = assertRenewalsDb(this.dataSource);
    return runRenewalsOp(async () => ({ success: true, message: MANAGER_RENEWALS_MESSAGES.RENEWALS_LISTED, data: await queryActiveBranchShifts(ds.manager, validLibraryId, scopedBranchId), requestId: resolveRenewalsRequestId(actor), statusCode: HttpStatus.OK }));
  }

  /** Lists active membership plans available for renewal checkout. */
  async listAvailablePlans(
    libraryId: string | undefined,
    actor: ManagerRenewalsActorContext = {},
  ): Promise<ApiSuccess<Array<{
    id: string;
    name: string;
    durationDays: number;
    priceMinor: number;
    comparePriceMinor: number | null;
    applicableShiftIds: string[];
    shiftSelectionMode: string;
    currency: string;
  }>>> {
    const validLibraryId = assertRenewalsUuid(libraryId, 'libraryId');
    const ds = assertRenewalsDb(this.dataSource);
    return runRenewalsOp(async () => {
      const plans = await this.readRepo.listAvailablePlans(ds.manager, validLibraryId);
      return { success: true, message: 'Membership plans loaded', data: plans, requestId: resolveRenewalsRequestId(actor), statusCode: HttpStatus.OK };
    });
  }
}
