// RESPONSIBILITY: Service orchestrating manager referral bonus reads, CSV export, creation, and approval.
// FLOW: ManagerMembersReferralBonusCommandController | ManagerMembersReferralBonusQueryController -> ManagerMembersReferralBonusService -> DataSource | ManagerMembersReferralBonusRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerMembersReferralBonusDatabaseUnavailableException,
  ManagerMembersReferralBonusTransactionFailedException,
  ManagerMembersReferralBonusValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-exceptions/manager-members-referral-bonus.exceptions.js';
import { ManagerMembersReferralBonusRepository } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-repositories/manager-members-referral-bonus.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerReferralBonusDomain } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-domain/manager-members-referral-bonus.domain.js';
import type {
  ApproveManagerReferralBonusDto,
  CreateManagerReferralBonusDto,
  ManagerReferralBonusListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-dto/manager-members-referral-bonus.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-members-referral-bonus.service implementation.
 */
@Injectable()
export class ManagerMembersReferralBonusService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersReferralBonusRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerMembersReferralBonusValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerMembersReferralBonusDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes listReferrals operation.
   * @returns Promise resolving to the operation result.
   */
  async listReferrals(
    libraryId?: string,
    query: ManagerReferralBonusListQueryDto = {},
  ): Promise<ApiSuccess<ManagerReferralBonusDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = query.branchId?.trim() ? this.assertUuid(query.branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listReferrals(ds.manager, validLibraryId, {
        ...query,
        ...(validBranchId ? { branchId: validBranchId } : {}),
      });
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.REFERRAL_BONUS_LISTED',
        data: items,
        meta: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersReferralBonusTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId?: string,
    query: ManagerReferralBonusListQueryDto = {},
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = query.branchId?.trim() ? this.assertUuid(query.branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listReferralsForExport(ds.manager, validLibraryId, {
        ...query,
        ...(validBranchId ? { branchId: validBranchId } : {}),
      });
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Referrer', 'Referred', 'Date', 'Status', 'Bonus', 'Method'].join(',');
      const lines = rows.map((r) =>
        [escape(r.referrer), escape(r.referred), escape(r.date), escape(r.status), escape(r.bonus), escape(r.method)].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.REFERRAL_BONUS_EXPORTED',
        data: {
          filename: `manager-referrals-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersReferralBonusTransactionFailedException();
    }
  }

  async createReferralBonus(
    libraryId: string | undefined,
    dto: CreateManagerReferralBonusDto,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.createReferralBonus(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.REFERRAL_BONUS_CREATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersReferralBonusTransactionFailedException();
    }
  }

  async approveReferralBonus(
    libraryId: string | undefined,
    id: string,
    dto: ApproveManagerReferralBonusDto,
  ): Promise<ApiSuccess<ManagerReferralBonusDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.approveReferralBonus(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.REFERRAL_BONUS_APPROVED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersReferralBonusTransactionFailedException();
    }
  }

  async deleteReferralBonus(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.deleteReferralBonus(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.REFERRAL_BONUS_DELETED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersReferralBonusTransactionFailedException();
    }
  }

  async listMemberOptions(libraryId?: string, branchId?: string) {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const data = await this.repository.listMemberOptions(ds.manager, validLibraryId, validBranchId);
      return { success: true as const, message: 'MANAGER.REFERRAL_MEMBER_OPTIONS_LISTED', data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersReferralBonusTransactionFailedException();
    }
  }
}
