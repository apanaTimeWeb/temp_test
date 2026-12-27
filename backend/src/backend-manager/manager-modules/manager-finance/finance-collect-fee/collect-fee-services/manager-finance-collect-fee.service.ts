// RESPONSIBILITY: Orchestration service for fee collection, student lookup, coupon validation, and payment modes.
// FLOW: controllers -> ManagerFinanceCollectFeeService -> read/write repositories -> ApiSuccess envelope

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_COLLECT_FEE_LIMITS,
  MANAGER_COLLECT_FEE_MESSAGES,
  MANAGER_COLLECT_FEE_PAYMENT_MODES,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';
import {
  ManagerFinanceCollectFeeNotFoundException,
  ManagerFinanceCollectFeeValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';
import { ManagerFinanceCollectFeeReadRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-read.repository.js';
import { ManagerFinanceCollectFeeRepository } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee.repository.js';
import {
  assertCollectFeeDb,
  assertCollectFeeUuid,
  normalizeCollectFeeMode,
  resolveCollectFeeRequestId,
  resolveScopedCollectFeeBranch,
  runCollectFeeOp,
  sanitizeCollectFeeText,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-services/manager-finance-collect-fee-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerCollectFeeCouponValidationDomain,
  ManagerCollectFeeLookupItemDomain,
  ManagerCollectFeeReceiptDomain,
  ManagerCollectFeeStudentPlanDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type {
  CreateManagerCollectFeeDto,
  ManagerCollectFeeLookupQueryDto,
  ManagerCollectFeeValidateCouponQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-dto/manager-finance-collect-fee.dto.js';
import type { ManagerCollectFeeActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-types/manager-finance-collect-fee.types.js';

@Injectable()
export class ManagerFinanceCollectFeeService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepo: ManagerFinanceCollectFeeReadRepository,
    private readonly repository: ManagerFinanceCollectFeeRepository,
  ) {}

  /** Searches students within tenant and branch scope with canonical PaginationMeta. */
  async lookupStudents(
    libraryId: string | undefined,
    query: ManagerCollectFeeLookupQueryDto,
    actor: ManagerCollectFeeActorContext = {},
  ): Promise<ApiSuccess<ManagerCollectFeeLookupItemDomain[]>> {
    const validLibraryId = assertCollectFeeUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedCollectFeeBranch(query.branchId, actor);
    const ds = assertCollectFeeDb(this.dataSource);
    return runCollectFeeOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerFinanceCollectFeeNotFoundException('Branch not found');
      }
      const res = await this.readRepo.lookupStudents(ds.manager, validLibraryId, {
        q: sanitizeCollectFeeText(query.q, MANAGER_COLLECT_FEE_LIMITS.SEARCH_MAX),
        branchId: scopedBranchId,
        page: query.page,
        limit: query.limit,
      });
      return {
        success: true,
        message: MANAGER_COLLECT_FEE_MESSAGES.STUDENTS_FOUND,
        data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolveCollectFeeRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  /** Retrieves active plan and due fee balance for a tenant-scoped student. */
  async getStudentPlan(
    libraryId: string | undefined,
    studentId: string,
    actor: ManagerCollectFeeActorContext = {},
  ): Promise<ApiSuccess<ManagerCollectFeeStudentPlanDomain>> {
    const validLibraryId = assertCollectFeeUuid(libraryId, 'libraryId');
    const validStudentId = assertCollectFeeUuid(studentId, 'studentId');
    const scopedActor: ManagerCollectFeeActorContext = {
      ...actor,
      actorBranchId: resolveScopedCollectFeeBranch(undefined, actor),
    };
    const ds = assertCollectFeeDb(this.dataSource);
    return runCollectFeeOp(async () => ({
      success: true,
      message: MANAGER_COLLECT_FEE_MESSAGES.STUDENT_PLAN_LOADED,
      data: await this.readRepo.getStudentPlan(ds.manager, validLibraryId, validStudentId, scopedActor),
      requestId: resolveCollectFeeRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }

  /** Returns live PostgreSQL-supported fee payment modes. */
  getPaymentModes(
    libraryId: string | undefined,
    actor: ManagerCollectFeeActorContext = {},
  ): ApiSuccess<readonly string[]> {
    assertCollectFeeUuid(libraryId, 'libraryId');
    return {
      success: true,
      message: MANAGER_COLLECT_FEE_MESSAGES.PAYMENT_MODES,
      data: MANAGER_COLLECT_FEE_PAYMENT_MODES,
      requestId: resolveCollectFeeRequestId(actor),
      statusCode: HttpStatus.OK,
    };
  }

  /** Validates an active coupon using the tenant library timezone business date. */
  async validateCoupon(
    libraryId: string | undefined,
    query: ManagerCollectFeeValidateCouponQueryDto,
    actor: ManagerCollectFeeActorContext = {},
  ): Promise<ApiSuccess<ManagerCollectFeeCouponValidationDomain>> {
    const validLibraryId = assertCollectFeeUuid(libraryId, 'libraryId');
    const validMemberId = query.memberId ? assertCollectFeeUuid(query.memberId, 'memberId') : undefined;
    const scopedBranchId = resolveScopedCollectFeeBranch(query.branchId, actor);
    const scopedActor: ManagerCollectFeeActorContext = {
      ...actor,
      actorBranchId: actor.actorBranchId ? assertCollectFeeUuid(actor.actorBranchId, 'actorBranchId') : undefined,
    };
    const ds = assertCollectFeeDb(this.dataSource);
    return runCollectFeeOp(async () => {
      const businessDate = await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const data = await this.readRepo.validateCoupon(
        ds.manager, validLibraryId,
        {
          code: sanitizeCollectFeeText(query.code, MANAGER_COLLECT_FEE_LIMITS.COUPON_CODE_MAX) ?? '',
          memberId: validMemberId, branchId: scopedBranchId, amountMinor: query.amountMinor, businessDate,
        },
        scopedActor,
      );
      return {
        success: true,
        message: MANAGER_COLLECT_FEE_MESSAGES.COUPON_VALID,
        data,
        requestId: resolveCollectFeeRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  /** Collects fee inside a PostgreSQL transaction using verified actor identity for received_by. */
  async collectFee(
    libraryId: string | undefined,
    dto: CreateManagerCollectFeeDto,
    actor: ManagerCollectFeeActorContext = {},
  ): Promise<ApiSuccess<ManagerCollectFeeReceiptDomain>> {
    const validLibraryId = assertCollectFeeUuid(libraryId, 'libraryId');
    const validMemberId = assertCollectFeeUuid(dto.memberId, 'memberId');
    const validCouponId = dto.couponId ? assertCollectFeeUuid(dto.couponId, 'couponId') : undefined;
    const validPromiseId = dto.promiseId ? assertCollectFeeUuid(dto.promiseId, 'promiseId') : undefined;
    const mode = normalizeCollectFeeMode(dto.mode);
    const scopedActor: ManagerCollectFeeActorContext = {
      ...actor,
      actorBranchId: actor.actorBranchId ? assertCollectFeeUuid(actor.actorBranchId, 'actorBranchId') : undefined,
    };
    const lateFeeMinor = dto.lateFeeMinor ?? 0;
    if (dto.amountMinor + lateFeeMinor <= 0) {
      throw new ManagerFinanceCollectFeeValidationException('Total collection amount must be greater than zero');
    }
    // Always attribute receipt collection strictly to verified JWT actor identity (ignore client-spoofed dto.receivedBy).
    const ds = assertCollectFeeDb(this.dataSource);
    return runCollectFeeOp(async () => {
      const data = await ds.transaction(async (em) => {
        const tenantToday = await this.readRepo.resolveTenantBusinessDate(em, validLibraryId);
        if (dto.paymentDate && dto.paymentDate > tenantToday) {
          throw new ManagerFinanceCollectFeeValidationException('Payment date cannot be in the future');
        }
        if (dto.periodStart && dto.periodEnd && dto.periodStart > dto.periodEnd) {
          throw new ManagerFinanceCollectFeeValidationException('Billing period start cannot be after period end');
        }
        if (dto.promisedDate && dto.promisedDate < tenantToday) {
          throw new ManagerFinanceCollectFeeValidationException('Promised payment date cannot be in the past');
        }
        const resolvedActorName = await this.readRepo.resolveActorDisplayName(em, validLibraryId, actor.actorId);
        const receivedBy = sanitizeCollectFeeText(resolvedActorName, MANAGER_COLLECT_FEE_LIMITS.RECEIVED_BY_MAX) ?? 'SYSTEM';
        const businessDate = dto.paymentDate ?? tenantToday;
        return this.repository.collectFee(
          em, validLibraryId,
          {
            memberId: validMemberId, amountMinor: dto.amountMinor, lateFeeMinor, mode,
            couponId: validCouponId, couponCode: sanitizeCollectFeeText(dto.couponCode, MANAGER_COLLECT_FEE_LIMITS.COUPON_CODE_MAX),
            promiseId: validPromiseId,
            txnId: sanitizeCollectFeeText(dto.txnId, MANAGER_COLLECT_FEE_LIMITS.TXN_ID_MAX), receivedBy,
            remark: sanitizeCollectFeeText(dto.remark, MANAGER_COLLECT_FEE_LIMITS.REMARK_MAX) ?? 'Fee collection',
            businessDate,
            billingMonth: dto.billingMonth,
            monthsToRenew: dto.monthsToRenew,
            collectionType: dto.collectionType,
            periodStart: dto.periodStart,
            periodEnd: dto.periodEnd,
            targetAmountMinor: dto.targetAmountMinor,
            promisedDate: dto.promisedDate,
            compositeItems: dto.compositeItems?.map((i) => ({
              id: i.id,
              label: sanitizeCollectFeeText(i.label, 120) ?? i.id,
              amountMinor: i.amountMinor,
              ...(i.type ? { type: sanitizeCollectFeeText(i.type, 40) } : {}),
              ...(i.category ? { category: sanitizeCollectFeeText(i.category, 40) } : {}),
            })),
          },
          scopedActor,
        );
      });
      return {
        success: true,
        message: MANAGER_COLLECT_FEE_MESSAGES.FEE_COLLECTED,
        data,
        requestId: resolveCollectFeeRequestId(actor),
        statusCode: HttpStatus.CREATED,
      };
    });
  }
}
