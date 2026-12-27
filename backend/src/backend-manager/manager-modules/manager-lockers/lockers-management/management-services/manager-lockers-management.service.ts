// RESPONSIBILITY: Service orchestrating lockers listing, member options, creation, allotment, release, and lost-key.
// FLOW: controllers -> ManagerLockersManagementService -> Repository -> ApiSuccess envelope

import { HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

import {
  MANAGER_LOCKERS_LIMITS,
  MANAGER_LOCKERS_MESSAGES,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import {
  ManagerLockersManagementNotFoundException,
  ManagerLockersManagementValidationException,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';
import { ManagerLockersManagementRepository } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management.repository.js';
import {
  assertLockerDb,
  assertLockerUuid,
  assertValidLockerDate,
  normalizeLockerStatusFilter,
  resolveLockerRequestId,
  resolveScopedLockerBranch,
  runLockerOp,
  sanitizeLockerText,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-services/manager-lockers-management-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerLockerItemDomain } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import type {
  AllotManagerLockerDto,
  CreateManagerLockerDto,
  ManagerLockersListQueryDto,
  ReportLostLockerKeyDto,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-dto/manager-lockers-management.dto.js';
import type {
  ManagerLockerActorContext,
  ManagerLockerMemberOption,
  ManagerLockerPolicy,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-types/manager-lockers-management.types.js';

@Injectable()
export class ManagerLockersManagementService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerLockersManagementRepository,
    @Inject(CoreQuotaPolicyService) private readonly quotaPolicy: CoreQuotaPolicyService,
  ) {}

  async listLockers(
    libraryId: string | undefined,
    query: ManagerLockersListQueryDto,
    actor: ManagerLockerActorContext = {},
  ): Promise<ApiSuccess<ManagerLockerItemDomain[]>> {
    const validLibraryId = assertLockerUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedLockerBranch(query.branchId, actor);
    const status = normalizeLockerStatusFilter(query.status);
    const ds = assertLockerDb(this.dataSource);
    return runLockerOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerLockersManagementNotFoundException('Branch not found');
      }
      const res = await this.repository.listLockers(ds.manager, validLibraryId, {
        branchId: scopedBranchId, status, page: query.page, limit: query.limit,
      });
      return {
        success: true, message: MANAGER_LOCKERS_MESSAGES.LOCKERS_LISTED, data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolveLockerRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async listMemberOptions(
    libraryId: string | undefined,
    branchId?: string,
    actor: ManagerLockerActorContext = {},
    search?: string,
  ): Promise<ApiSuccess<ManagerLockerMemberOption[]>> {
    const validLibraryId = assertLockerUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedLockerBranch(branchId, actor);
    const ds = assertLockerDb(this.dataSource);
    return runLockerOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerLockersManagementNotFoundException('Branch not found');
      }
      return {
        success: true, message: MANAGER_LOCKERS_MESSAGES.MEMBER_OPTIONS_LISTED,
        data: await this.repository.listMemberOptions(ds.manager, validLibraryId, scopedBranchId, search),
        requestId: resolveLockerRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async getLockerPolicy(
    libraryId: string | undefined,
    branchId?: string,
    actor: ManagerLockerActorContext = {},
  ): Promise<ApiSuccess<ManagerLockerPolicy | null>> {
    const validLibraryId = assertLockerUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedLockerBranch(branchId, actor);
    const ds = assertLockerDb(this.dataSource);
    return runLockerOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerLockersManagementNotFoundException('Branch not found');
      }
      return {
        success: true, message: MANAGER_LOCKERS_MESSAGES.POLICY_FETCHED,
        data: await this.repository.getLockerPolicy(ds.manager, validLibraryId, scopedBranchId),
        requestId: resolveLockerRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async createLocker(
    libraryId: string | undefined,
    dto: CreateManagerLockerDto,
    actor: ManagerLockerActorContext = {},
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    const validLibraryId = assertLockerUuid(libraryId, 'libraryId');
    const lockerCode = sanitizeLockerText(dto.lockerCode, MANAGER_LOCKERS_LIMITS.LOCKER_CODE_MAX)?.toUpperCase();
    if (!lockerCode) throw new ManagerLockersManagementValidationException('Valid lockerCode is required');
    const scopedBranchId = resolveScopedLockerBranch(dto.branchId, actor);
    const keyNumber = sanitizeLockerText(dto.keyNumber, MANAGER_LOCKERS_LIMITS.KEY_NUMBER_MAX);
    const status = dto.status === 'MAINTENANCE' ? 'MAINTENANCE' : 'FREE';
    const ds = assertLockerDb(this.dataSource);
    return runLockerOp(async () => ({
      success: true, message: MANAGER_LOCKERS_MESSAGES.LOCKER_CREATED,
      data: await ds.transaction(async (em) => {
        if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(em, validLibraryId, scopedBranchId))) {
          throw new ManagerLockersManagementNotFoundException('Branch not found');
        }
        await this.quotaPolicy.assertCanCreate({ executor: em, libraryId: validLibraryId, resource: 'LOCKERS', delta: 1 });
        return this.repository.createLocker(em, validLibraryId, { lockerCode, branchId: scopedBranchId, keyNumber, status }, actor);
      }),
      requestId: resolveLockerRequestId(actor), statusCode: HttpStatus.CREATED,
    }));
  }

  async allotLocker(
    libraryId: string | undefined,
    lockerId: string,
    dto: AllotManagerLockerDto,
    actor: ManagerLockerActorContext = {},
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    const validLibraryId = assertLockerUuid(libraryId, 'libraryId');
    const validLockerId = assertLockerUuid(lockerId, 'lockerId');
    const memberId = assertLockerUuid(dto.memberId, 'memberId');
    const expiryDate = assertValidLockerDate(dto.expiryDate, 'expiryDate');
    const keyNumber = sanitizeLockerText(dto.keyNumber, MANAGER_LOCKERS_LIMITS.KEY_NUMBER_MAX);
    const scopedActor: ManagerLockerActorContext = { ...actor, actorBranchId: resolveScopedLockerBranch(undefined, actor) };
    const ds = assertLockerDb(this.dataSource);
    return runLockerOp(async () => ({
      success: true, message: MANAGER_LOCKERS_MESSAGES.LOCKER_ALLOTTED,
      data: await ds.transaction(async (em) => {
        const businessDate = await this.repository.resolveTenantBusinessDate(em, validLibraryId);
        if (expiryDate && expiryDate < businessDate) {
          throw new ManagerLockersManagementValidationException('Locker expiryDate cannot be in the past');
        }
        return this.repository.allotLocker(em, validLibraryId, validLockerId, { memberId, keyNumber, expiryDate, businessDate }, scopedActor);
      }),
      requestId: resolveLockerRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async releaseLocker(
    libraryId: string | undefined,
    lockerId: string,
    actor: ManagerLockerActorContext = {},
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    const validLibraryId = assertLockerUuid(libraryId, 'libraryId');
    const validLockerId = assertLockerUuid(lockerId, 'lockerId');
    const scopedActor: ManagerLockerActorContext = { ...actor, actorBranchId: resolveScopedLockerBranch(undefined, actor) };
    const ds = assertLockerDb(this.dataSource);
    return runLockerOp(async () => ({
      success: true, message: MANAGER_LOCKERS_MESSAGES.LOCKER_RELEASED,
      data: await ds.transaction((em) => this.repository.releaseLocker(em, validLibraryId, validLockerId, scopedActor)),
      requestId: resolveLockerRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async reportLostKey(
    libraryId: string | undefined,
    lockerId: string,
    dto: ReportLostLockerKeyDto,
    actor: ManagerLockerActorContext = {},
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    const validLibraryId = assertLockerUuid(libraryId, 'libraryId');
    const validLockerId = assertLockerUuid(lockerId, 'lockerId');
    const notes = sanitizeLockerText(dto.notes, MANAGER_LOCKERS_LIMITS.NOTES_MAX);
    const scopedActor: ManagerLockerActorContext = { ...actor, actorBranchId: resolveScopedLockerBranch(undefined, actor) };
    const ds = assertLockerDb(this.dataSource);
    return runLockerOp(async () => ({
      success: true, message: MANAGER_LOCKERS_MESSAGES.LOCKER_LOST_KEY_REPORTED,
      data: await ds.transaction(async (em) => {
        const businessDate = await this.repository.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.reportLostKey(em, validLibraryId, validLockerId, {
          fineMinor: dto.fineMinor, deductFromDeposit: Boolean(dto.deductFromDeposit),
          vacateNow: Boolean(dto.vacateNow), notes, businessDate,
        }, scopedActor);
      }),
      requestId: resolveLockerRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }
}
