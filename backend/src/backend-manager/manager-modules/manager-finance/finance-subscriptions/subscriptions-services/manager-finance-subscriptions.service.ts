// RESPONSIBILITY: Service orchestrating subscriptions reads, bounded formula-safe CSV, cancel, renew, and upgrade.
// FLOW: controllers -> ManagerFinanceSubscriptionsService -> read/write repositories -> ApiSuccess envelope

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_SUBSCRIPTIONS_LIMITS,
  MANAGER_SUBSCRIPTIONS_MESSAGES,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';
import {
  ManagerFinanceSubscriptionsNotFoundException,
  ManagerFinanceSubscriptionsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';
import {
  dispatchSubscriptionsBulkNotifyTx,
  type SubscriptionBulkNotifyResult,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-notify.helper.js';
import { ManagerFinanceSubscriptionsReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-read.repository.js';
import { ManagerFinanceSubscriptionsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions.repository.js';
import {
  assertSubDb,
  assertSubUuid,
  escapeSubCsvCell,
  normalizeSubPaymentMode,
  normalizeSubStatusFilter,
  resolveScopedSubBranch,
  resolveSubRequestId,
  runSubOp,
  sanitizeSubText,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-services/manager-finance-subscriptions-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceSubscriptionDomain } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-domain/manager-finance-subscriptions.domain.js';
import type {
  BulkNotifyManagerSubscriptionsDto,
  CancelManagerSubscriptionDto,
  ManagerFinanceSubscriptionsQueryDto,
  RenewManagerSubscriptionDto,
  UpgradeManagerSubscriptionDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-dto/manager-finance-subscriptions.dto.js';
import type {
  ManagerSubscriptionActorContext,
  ManagerSubscriptionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-types/manager-finance-subscriptions.types.js';

@Injectable()
export class ManagerFinanceSubscriptionsService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepo: ManagerFinanceSubscriptionsReadRepository,
    private readonly repository: ManagerFinanceSubscriptionsRepository,
  ) {}

  async listSubscriptions(
    libraryId: string | undefined,
    query: ManagerFinanceSubscriptionsQueryDto,
    actor: ManagerSubscriptionActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain[]>> {
    const validLibraryId = assertSubUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedSubBranch(query.branchId, actor);
    const memberId = query.memberId ? assertSubUuid(query.memberId, 'memberId') : undefined;
    const status = normalizeSubStatusFilter(query.status);
    const ds = assertSubDb(this.dataSource);
    return runSubOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceSubscriptionsNotFoundException('Branch not found');
      }
      const res = await this.readRepo.listSubscriptions(ds.manager, validLibraryId, {
        branchId: scopedBranchId, memberId, status,
        search: sanitizeSubText(query.search, MANAGER_SUBSCRIPTIONS_LIMITS.SEARCH_MAX),
        plan: sanitizeSubText(query.plan, MANAGER_SUBSCRIPTIONS_LIMITS.PLAN_NAME_MAX),
        shift: sanitizeSubText(query.shift, MANAGER_SUBSCRIPTIONS_LIMITS.SHIFT_NAME_MAX),
        page: query.page, limit: query.limit,
      });
      return {
        success: true, message: MANAGER_SUBSCRIPTIONS_MESSAGES.SUBSCRIPTIONS_LISTED, data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolveSubRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerFinanceSubscriptionsQueryDto,
    actor: ManagerSubscriptionActorContext = {},
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = assertSubUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedSubBranch(query.branchId, actor);
    const memberId = query.memberId ? assertSubUuid(query.memberId, 'memberId') : undefined;
    const status = normalizeSubStatusFilter(query.status);
    const search = sanitizeSubText(query.search, MANAGER_SUBSCRIPTIONS_LIMITS.SEARCH_MAX);
    const plan = sanitizeSubText(query.plan, MANAGER_SUBSCRIPTIONS_LIMITS.PLAN_NAME_MAX);
    const shift = sanitizeSubText(query.shift, MANAGER_SUBSCRIPTIONS_LIMITS.SHIFT_NAME_MAX);
    const ds = assertSubDb(this.dataSource);
    return runSubOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceSubscriptionsNotFoundException('Branch not found');
      }
      const businessDate = await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const collected: ManagerFinanceSubscriptionDomain[] = [];
      let page = 1;
      while (collected.length < MANAGER_SUBSCRIPTIONS_LIMITS.EXPORT_MAX_ROWS) {
        const chunk = await this.readRepo.listSubscriptions(ds.manager, validLibraryId, {
          branchId: scopedBranchId, memberId, status, search, plan, shift, page, limit: MANAGER_SUBSCRIPTIONS_LIMITS.LIST_LIMIT_MAX,
        });
        collected.push(...chunk.items);
        if (chunk.items.length < MANAGER_SUBSCRIPTIONS_LIMITS.LIST_LIMIT_MAX || collected.length >= chunk.total) break;
        page += 1;
      }
      const rows = collected.slice(0, MANAGER_SUBSCRIPTIONS_LIMITS.EXPORT_MAX_ROWS);
      const toMajor = (minor: number | bigint, currency = 'INR') => {
        const code = /^[A-Z]{3}$/.test(currency.toUpperCase()) ? currency.toUpperCase() : 'INR';
        let digits = 2;
        try { digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2; } catch { digits = 2; }
        const val = typeof minor === 'bigint' ? minor : BigInt(Math.trunc(Number(minor) || 0));
        const factor = 10n ** BigInt(digits);
        const abs = val < 0n ? -val : val;
        return digits === 0 ? `${val < 0n ? '-' : ''}${abs}` : `${val < 0n ? '-' : ''}${abs / factor}.${String(abs % factor).padStart(digits, '0')}`;
      };
      const header = ['Smart ID', 'Name', 'Plan', 'Shift', 'Start Date', 'End Date', 'Total', 'Paid', 'Due', 'Currency', 'Status'].join(',');
      const lines = rows.map((r) => {
        const cur = r.currency ?? 'INR';
        return [
          escapeSubCsvCell(r.smartId), escapeSubCsvCell(r.studentName), escapeSubCsvCell(r.planName), escapeSubCsvCell(r.shiftName),
          escapeSubCsvCell(r.startDate), escapeSubCsvCell(r.endDate),
          toMajor(r.totalAmountMinor, cur), toMajor(r.paidAmountMinor, cur), toMajor(r.dueAmountMinor, cur), escapeSubCsvCell(cur), escapeSubCsvCell(r.status),
        ].join(',');
      });
      return {
        success: true, message: MANAGER_SUBSCRIPTIONS_MESSAGES.SUBSCRIPTIONS_EXPORTED,
        data: { filename: `manager-subscriptions-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: rows.length },
        requestId: resolveSubRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async getSubscriptionById(
    libraryId: string | undefined,
    id: string,
    actor: ManagerSubscriptionActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    const validLibraryId = assertSubUuid(libraryId, 'libraryId');
    const validId = assertSubUuid(id, 'id');
    const scopedActor: ManagerSubscriptionActorContext = { ...actor, actorBranchId: resolveScopedSubBranch(undefined, actor) };
    const ds = assertSubDb(this.dataSource);
    return runSubOp(async () => ({
      success: true, message: MANAGER_SUBSCRIPTIONS_MESSAGES.SUBSCRIPTION_LOADED,
      data: await this.readRepo.getSubscriptionById(ds.manager, validLibraryId, validId, scopedActor),
      requestId: resolveSubRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async listOptions(
    libraryId: string | undefined,
    branchId: string | undefined,
    actor: ManagerSubscriptionActorContext = {},
  ): Promise<ApiSuccess<ManagerSubscriptionOptionsDomain>> {
    const validLibraryId = assertSubUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedSubBranch(branchId, actor);
    const ds = assertSubDb(this.dataSource);
    return runSubOp(async () => ({
      success: true, message: MANAGER_SUBSCRIPTIONS_MESSAGES.SUBSCRIPTIONS_LISTED,
      data: await this.readRepo.listOptions(ds.manager, validLibraryId, scopedBranchId),
      requestId: resolveSubRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async cancelSubscription(
    libraryId: string | undefined,
    id: string,
    dto: CancelManagerSubscriptionDto = {},
    actor: ManagerSubscriptionActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    const validLibraryId = assertSubUuid(libraryId, 'libraryId');
    const validId = assertSubUuid(id, 'id');
    const reason = sanitizeSubText(dto.reason, MANAGER_SUBSCRIPTIONS_LIMITS.REASON_MAX) ?? 'Cancelled by manager';
    const scopedActor: ManagerSubscriptionActorContext = { ...actor, actorBranchId: resolveScopedSubBranch(undefined, actor) };
    const ds = assertSubDb(this.dataSource);
    return runSubOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.cancelSubscription(em, validLibraryId, validId, { reason, businessDate }, scopedActor);
      });
      return { success: true, message: MANAGER_SUBSCRIPTIONS_MESSAGES.SUBSCRIPTION_CANCELLED, data, requestId: resolveSubRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async renewSubscription(
    libraryId: string | undefined,
    id: string,
    dto: RenewManagerSubscriptionDto,
    actor: ManagerSubscriptionActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    const validLibraryId = assertSubUuid(libraryId, 'libraryId');
    const validId = assertSubUuid(id, 'id');
    const paymentMode = normalizeSubPaymentMode(dto.paymentMode);
    const referenceNo = sanitizeSubText(dto.referenceNo, MANAGER_SUBSCRIPTIONS_LIMITS.TXN_REF_MAX) ?? null;
    const couponCode = sanitizeSubText(dto.couponCode, 40) ?? null;
    const scopedActor: ManagerSubscriptionActorContext = { ...actor, actorBranchId: resolveScopedSubBranch(undefined, actor) };
    const ds = assertSubDb(this.dataSource);
    return runSubOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.renewSubscription(em, validLibraryId, validId, {
          months: dto.months, amountPaidMinor: dto.amountPaidMinor, discountMinor: dto.discountMinor ?? 0,
          paymentMode, referenceNo, couponCode, businessDate,
        }, scopedActor);
      });
      return { success: true, message: MANAGER_SUBSCRIPTIONS_MESSAGES.SUBSCRIPTION_RENEWED, data, requestId: resolveSubRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async upgradeSubscription(
    libraryId: string | undefined,
    id: string,
    dto: UpgradeManagerSubscriptionDto,
    actor: ManagerSubscriptionActorContext = {},
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    const validLibraryId = assertSubUuid(libraryId, 'libraryId');
    const validId = assertSubUuid(id, 'id');
    const newPlanName = sanitizeSubText(dto.newPlanName, MANAGER_SUBSCRIPTIONS_LIMITS.PLAN_NAME_MAX);
    const newShiftName = sanitizeSubText(dto.newShiftName, MANAGER_SUBSCRIPTIONS_LIMITS.SHIFT_NAME_MAX);
    if (!newPlanName || !newShiftName) throw new ManagerFinanceSubscriptionsValidationException('Valid plan and shift names are required');
    const paymentMode = normalizeSubPaymentMode(dto.paymentMode, 'UPI');
    const scopedActor: ManagerSubscriptionActorContext = { ...actor, actorBranchId: resolveScopedSubBranch(undefined, actor) };
    const ds = assertSubDb(this.dataSource);
    return runSubOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.upgradeSubscription(em, validLibraryId, validId, {
          targetPlanId: dto.targetPlanId, targetShiftId: dto.targetShiftId,
          newPlanName, newShiftName, netPayableMinor: dto.netPayableMinor, paymentMode, businessDate,
        }, scopedActor);
      });
      return { success: true, message: MANAGER_SUBSCRIPTIONS_MESSAGES.SUBSCRIPTION_UPGRADED, data, requestId: resolveSubRequestId(actor), statusCode: HttpStatus.OK };
    });
  }

  async bulkNotify(
    libraryId: string | undefined,
    dto: BulkNotifyManagerSubscriptionsDto,
    actor: ManagerSubscriptionActorContext = {},
  ): Promise<ApiSuccess<SubscriptionBulkNotifyResult>> {
    const validLibraryId = assertSubUuid(libraryId, 'libraryId');
    const scopedActor: ManagerSubscriptionActorContext = { ...actor, actorBranchId: resolveScopedSubBranch(undefined, actor) };
    const ds = assertSubDb(this.dataSource);
    return runSubOp(async () => {
      const data = await ds.transaction((em) =>
        dispatchSubscriptionsBulkNotifyTx(em, validLibraryId, {
          channel: dto.channel,
          subscriptionIds: dto.subscriptionIds,
          subject: sanitizeSubText(dto.subject, MANAGER_SUBSCRIPTIONS_LIMITS.NOTIF_TITLE_MAX),
          message: sanitizeSubText(dto.message, MANAGER_SUBSCRIPTIONS_LIMITS.NOTIF_BODY_MAX),
        }, scopedActor),
      );
      return { success: true, message: MANAGER_SUBSCRIPTIONS_MESSAGES.BULK_NOTIFY_QUEUED, data, requestId: resolveSubRequestId(actor), statusCode: HttpStatus.OK };
    });
  }
}
