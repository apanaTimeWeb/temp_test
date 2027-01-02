// RESPONSIBILITY: Service orchestrating referral bonuses with branch scope, formula-safe CSV, and envelopes.
// FLOW: controllers -> ManagerMembersReferralBonusService -> guard helper -> repository

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_MEMBERS_REFERRAL_BONUS_MESSAGES,
  MANAGER_REFERRAL_BONUS_LIMITS,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';
import {
  ManagerMembersReferralBonusNotFoundException,
  ManagerMembersReferralBonusValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-exceptions/manager-members-referral-bonus.exceptions.js';
import { ManagerMembersReferralBonusRepository } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus.repository.js';
import {
  assertRefDb,
  assertRefUuid,
  escapeRefCsvCell,
  resolveRefRequestId,
  resolveScopedRefBranch,
  runRefOp,
  sanitizeRefText,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-services/manager-members-referral-bonus-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';
import type {
  ApproveManagerReferralBonusDto,
  CreateManagerReferralBonusDto,
  ManagerReferralBonusListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-dto/manager-members-referral-bonus.dto.js';
import type {
  ManagerReferralActorContext,
  ManagerReferralMemberOption,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-types/manager-members-referral-bonus.types.js';

/** manager-members-referral-bonus.service implementation. */
@Injectable()
export class ManagerMembersReferralBonusService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersReferralBonusRepository,
  ) {}

  async listReferrals(
    libraryId?: string,
    query: ManagerReferralBonusListQueryDto = {},
    actor: ManagerReferralActorContext = {},
  ): Promise<ApiSuccess<ManagerReferralBonusDomain[]>> {
    const validLibraryId = assertRefUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedRefBranch(query.branchId, actor);
    const ds = assertRefDb(this.dataSource);
    return runRefOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerMembersReferralBonusNotFoundException('Branch not found');
      }
      const dateFrom = query.dateFrom?.trim().slice(0, 10);
      const dateTo = query.dateTo?.trim().slice(0, 10);
      if ((dateFrom && !/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) || (dateTo && !/^\d{4}-\d{2}-\d{2}$/.test(dateTo))) {
        throw new ManagerMembersReferralBonusValidationException('Invalid date filter format (expected YYYY-MM-DD)');
      }
      if (dateFrom && dateTo && dateFrom > dateTo) {
        throw new ManagerMembersReferralBonusValidationException('dateFrom must be on or before dateTo');
      }
      const { items, total, page, limit } = await this.repository.listReferrals(ds.manager, validLibraryId, {
        branchId: scopedBranchId,
        status: query.status,
        method: query.method,
        search: query.search,
        dateFrom,
        dateTo,
        page: query.page,
        limit: query.limit,
      });
      return {
        success: true, message: MANAGER_MEMBERS_REFERRAL_BONUS_MESSAGES.LISTED, data: items,
        meta: buildPaginationMeta(total, page, limit), requestId: resolveRefRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async exportCsv(
    libraryId?: string,
    query: ManagerReferralBonusListQueryDto = {},
    actor: ManagerReferralActorContext = {},
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = assertRefUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedRefBranch(query.branchId, actor);
    const ds = assertRefDb(this.dataSource);
    return runRefOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerMembersReferralBonusNotFoundException('Branch not found');
      }
      const businessDate = await this.repository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const rows = await this.repository.listReferralsForExport(ds.manager, validLibraryId, {
        branchId: scopedBranchId,
        status: query.status,
        method: query.method,
        search: query.search,
        dateFrom: query.dateFrom?.trim().slice(0, 10),
        dateTo: query.dateTo?.trim().slice(0, 10),
      });
      const header = ['Referrer', 'Referred', 'Date', 'Status', 'Bonus', 'Method'].join(',');
      const lines = rows.map((r) => [
        escapeRefCsvCell(r.referrer), escapeRefCsvCell(r.referred), escapeRefCsvCell(r.date),
        escapeRefCsvCell(r.status), escapeRefCsvCell(r.bonus), escapeRefCsvCell(r.method),
      ].join(','));
      return {
        success: true, message: MANAGER_MEMBERS_REFERRAL_BONUS_MESSAGES.EXPORTED,
        data: { filename: `manager-referrals-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: rows.length },
        requestId: resolveRefRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async createReferralBonus(
    libraryId: string | undefined,
    dto: CreateManagerReferralBonusDto,
    actor: ManagerReferralActorContext = {},
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    const validLibraryId = assertRefUuid(libraryId, 'libraryId');
    const referrerMemberId = assertRefUuid(dto.referrerMemberId, 'referrerMemberId');
    const referredMemberId = dto.referredMemberId ? assertRefUuid(dto.referredMemberId, 'referredMemberId') : undefined;
    const referredMemberName = sanitizeRefText(dto.referredMemberName, MANAGER_REFERRAL_BONUS_LIMITS.NAME_MAX);
    if (!referredMemberName) throw new ManagerMembersReferralBonusValidationException('Referred member name is required');
    const scopedActor: ManagerReferralActorContext = { ...actor, actorBranchId: resolveScopedRefBranch(undefined, actor) };
    const ds = assertRefDb(this.dataSource);
    return runRefOp(async () => ({
      success: true, message: MANAGER_MEMBERS_REFERRAL_BONUS_MESSAGES.CREATED,
      data: await ds.transaction((em) => this.repository.createReferralBonus(em, validLibraryId, {
        referrerMemberId, referredMemberId, referredMemberName, bonusMinor: dto.bonusMinor, plannedMethod: dto.plannedMethod,
      }, scopedActor)),
      requestId: resolveRefRequestId(actor), statusCode: HttpStatus.CREATED,
    }));
  }

  async approveReferralBonus(
    libraryId: string | undefined,
    id: string,
    dto: ApproveManagerReferralBonusDto,
    actor: ManagerReferralActorContext = {},
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    const validLibraryId = assertRefUuid(libraryId, 'libraryId');
    const validId = assertRefUuid(id, 'id');
    const scopedActor: ManagerReferralActorContext = { ...actor, actorBranchId: resolveScopedRefBranch(undefined, actor) };
    const ds = assertRefDb(this.dataSource);
    return runRefOp(async () => ({
      success: true, message: MANAGER_MEMBERS_REFERRAL_BONUS_MESSAGES.APPROVED,
      data: await ds.transaction((em) => this.repository.approveReferralBonus(em, validLibraryId, validId, {
        redeemAmountMinor: dto.redeemAmountMinor,
        method: sanitizeRefText(dto.method, MANAGER_REFERRAL_BONUS_LIMITS.METHOD_MAX),
        notes: sanitizeRefText(dto.notes, MANAGER_REFERRAL_BONUS_LIMITS.NOTES_MAX),
      }, scopedActor)),
      requestId: resolveRefRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async reverseReferralVoucher(
    libraryId: string | undefined,
    id: string,
    voucherId: string,
    reason: string | undefined,
    actor: ManagerReferralActorContext = {},
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    const validLibraryId = assertRefUuid(libraryId, 'libraryId');
    const validId = assertRefUuid(id, 'id');
    const validVoucherId = assertRefUuid(voucherId, 'voucherId');
    const scopedActor: ManagerReferralActorContext = { ...actor, actorBranchId: resolveScopedRefBranch(undefined, actor) };
    const ds = assertRefDb(this.dataSource);
    return runRefOp(async () => ({
      success: true, message: MANAGER_MEMBERS_REFERRAL_BONUS_MESSAGES.REVERSED,
      data: await ds.transaction((em) => this.repository.reverseReferralVoucher(
        em, validLibraryId, validId, validVoucherId,
        sanitizeRefText(reason, MANAGER_REFERRAL_BONUS_LIMITS.NOTES_MAX),
        scopedActor,
      )),
      requestId: resolveRefRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async deleteReferralBonus(
    libraryId: string | undefined,
    id: string,
    actor: ManagerReferralActorContext = {},
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    const validLibraryId = assertRefUuid(libraryId, 'libraryId');
    const validId = assertRefUuid(id, 'id');
    const scopedActor: ManagerReferralActorContext = { ...actor, actorBranchId: resolveScopedRefBranch(undefined, actor) };
    const ds = assertRefDb(this.dataSource);
    return runRefOp(async () => ({
      success: true, message: MANAGER_MEMBERS_REFERRAL_BONUS_MESSAGES.DELETED,
      data: await ds.transaction((em) => this.repository.deleteReferralBonus(em, validLibraryId, validId, scopedActor)),
      requestId: resolveRefRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async listMemberOptions(
    libraryId?: string,
    branchId?: string,
    actor: ManagerReferralActorContext = {},
    search?: string,
  ): Promise<ApiSuccess<ManagerReferralMemberOption[]>> {
    const validLibraryId = assertRefUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedRefBranch(branchId, actor);
    const ds = assertRefDb(this.dataSource);
    return runRefOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerMembersReferralBonusNotFoundException('Branch not found');
      }
      return {
        success: true, message: MANAGER_MEMBERS_REFERRAL_BONUS_MESSAGES.MEMBER_OPTIONS,
        data: await this.repository.listMemberOptions(ds.manager, validLibraryId, scopedBranchId, search),
        requestId: resolveRefRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }
}
