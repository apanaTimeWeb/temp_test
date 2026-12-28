// RESPONSIBILITY: Service orchestrating group admissions with verified actor, branch scope, and tenant date.
// FLOW: controllers -> ManagerMembersGroupAdmissionService -> guard helper -> repository

import { HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

import {
  MANAGER_GROUP_ADMISSION_LIMITS,
  MANAGER_GROUP_ADMISSION_MESSAGES,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';
import {
  ManagerGroupAdmissionNotFoundException,
  ManagerGroupAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import { ManagerMembersGroupAdmissionRepository } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission.repository.js';
import {
  assertGrpDb,
  assertGrpUuid,
  assertValidGrpDate,
  normalizeGrpPaymentMode,
  resolveGrpRequestId,
  resolveScopedGrpBranch,
  runGrpOp,
  sanitizeGrpText,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-services/manager-members-group-admission-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerGroupAdmissionDomain } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type {
  CreateManagerGroupAdmissionDto,
  ManagerGroupAdmissionListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-dto/manager-members-group-admission.dto.js';
import type {
  ManagerGroupActorContext,
  ManagerGroupOptionsPayload,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-types/manager-members-group-admission.types.js';

/** manager-members-group-admission.service implementation. */
@Injectable()
export class ManagerMembersGroupAdmissionService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersGroupAdmissionRepository,
    @Inject(CoreQuotaPolicyService) private readonly quotaPolicy: CoreQuotaPolicyService,
  ) {}

  async listGroups(
    libraryId?: string,
    query: ManagerGroupAdmissionListQueryDto = {},
    actor: ManagerGroupActorContext = {},
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain[]>> {
    const validLibraryId = assertGrpUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedGrpBranch(query.branchId, actor);
    const ds = assertGrpDb(this.dataSource);
    return runGrpOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerGroupAdmissionNotFoundException('Branch not found');
      }
      const { items, total, page, limit } = await this.repository.listGroups(ds.manager, validLibraryId, {
        branchId: scopedBranchId, search: sanitizeGrpText(query.search, 100), page: query.page, limit: query.limit,
      });
      return {
        success: true, message: MANAGER_GROUP_ADMISSION_MESSAGES.LISTED, data: items,
        meta: buildPaginationMeta(total, page, limit), requestId: resolveGrpRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async getGroupById(
    libraryId: string | undefined,
    id: string,
    actor: ManagerGroupActorContext = {},
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain>> {
    const validLibraryId = assertGrpUuid(libraryId, 'libraryId');
    const validId = assertGrpUuid(id, 'id');
    const scopedActor: ManagerGroupActorContext = { ...actor, actorBranchId: resolveScopedGrpBranch(undefined, actor) };
    const ds = assertGrpDb(this.dataSource);
    return runGrpOp(async () => ({
      success: true, message: MANAGER_GROUP_ADMISSION_MESSAGES.FETCHED,
      data: await this.repository.getGroupById(ds.manager, validLibraryId, validId, scopedActor),
      requestId: resolveGrpRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async createGroupAdmission(
    libraryId: string | undefined,
    dto: CreateManagerGroupAdmissionDto,
    actor: ManagerGroupActorContext = {},
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain>> {
    const validLibraryId = assertGrpUuid(libraryId, 'libraryId');
    const validBranchId = resolveScopedGrpBranch(dto.branchId, actor);
    if (!validBranchId) throw new ManagerGroupAdmissionValidationException('Valid branchId UUID is required');
    const validPlanId = assertGrpUuid(dto.planId, 'planId');
    const groupName = sanitizeGrpText(dto.groupName, MANAGER_GROUP_ADMISSION_LIMITS.GROUP_NAME_MAX);
    const coordinatorName = sanitizeGrpText(dto.coordinatorName, MANAGER_GROUP_ADMISSION_LIMITS.NAME_MAX);
    if (!groupName || !coordinatorName) {
      throw new ManagerGroupAdmissionValidationException('Valid groupName and coordinatorName are required');
    }
    const paymentMode = normalizeGrpPaymentMode(dto.paymentMode);
    if (!Array.isArray(dto.members) || dto.members.length === 0 || dto.members.length > MANAGER_GROUP_ADMISSION_LIMITS.MEMBERS_MAX) {
      throw new ManagerGroupAdmissionValidationException('Provide between 1 and 100 members');
    }
    const members = dto.members.map((m) => {
      const fullName = sanitizeGrpText(m.fullName, MANAGER_GROUP_ADMISSION_LIMITS.NAME_MAX);
      const phone = m.phone?.trim();
      if (!fullName || !phone || !/^[6-9]\d{9}$/.test(phone)) {
        throw new ManagerGroupAdmissionValidationException('Each member needs valid fullName and 10-digit phone');
      }
      const email = sanitizeGrpText(m.email, MANAGER_GROUP_ADMISSION_LIMITS.EMAIL_MAX)?.toLowerCase();
      return {
        fullName, phone, email,
        planId: m.planId?.trim() ? assertGrpUuid(m.planId, 'planId') : undefined,
        shiftId: assertGrpUuid(m.shiftId, 'shiftId'),
        seatId: assertGrpUuid(m.seatId, 'seatId'),
        lockerId: m.lockerId?.trim() ? assertGrpUuid(m.lockerId, 'lockerId') : undefined,
        gender: sanitizeGrpText(m.gender, 24),
        dob: assertValidGrpDate(m.dob, 'dob'),
        department: sanitizeGrpText(m.department, 80),
        address: sanitizeGrpText(m.address, 255),
        bloodGroup: sanitizeGrpText(m.bloodGroup, 16),
        guardianName: sanitizeGrpText(m.guardianName, 120),
        parentPhone: sanitizeGrpText(m.parentPhone, 10),
        paymentMode: m.paymentMode ? normalizeGrpPaymentMode(m.paymentMode) : undefined,
      };
    });
    const scopedActor: ManagerGroupActorContext = { ...actor, actorBranchId: resolveScopedGrpBranch(undefined, actor) };
    const ds = assertGrpDb(this.dataSource);
    return runGrpOp(async () => {
      const data = await ds.transaction(async (em) => {
        await this.quotaPolicy.assertCanCreate({ executor: em, libraryId: validLibraryId, resource: 'MEMBERS', delta: members.length });
        const businessDate = await this.repository.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.createGroupAdmission(em, validLibraryId, {
          branchId: validBranchId, groupName,
          organizationName: sanitizeGrpText(dto.organizationName, MANAGER_GROUP_ADMISSION_LIMITS.ORG_NAME_MAX) ?? null,
          coordinatorName, coordinatorPhone: dto.coordinatorPhone.trim(), planId: validPlanId,
          discountMinor: dto.discountMinor ?? 0, dueFeeMinor: dto.dueFeeMinor, amountPaidMinor: dto.amountPaidMinor, paymentMode, businessDate, members,
        }, scopedActor);
      });
      return {
        success: true, message: MANAGER_GROUP_ADMISSION_MESSAGES.CREATED,
        data, requestId: resolveGrpRequestId(actor), statusCode: HttpStatus.CREATED,
      };
    });
  }

  async getBranchContext(
    libraryId?: string,
    actor: ManagerGroupActorContext = {},
  ): Promise<ApiSuccess<{ branchId: string | null }>> {
    const validLibraryId = assertGrpUuid(libraryId, 'libraryId');
    const scopedActor: ManagerGroupActorContext = { ...actor, actorBranchId: resolveScopedGrpBranch(undefined, actor) };
    const ds = assertGrpDb(this.dataSource);
    return runGrpOp(async () => ({
      success: true, message: MANAGER_GROUP_ADMISSION_MESSAGES.BRANCH_CONTEXT,
      data: await this.repository.getBranchContext(ds.manager, validLibraryId, scopedActor),
      requestId: resolveGrpRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async getGroupOptions(
    libraryId?: string,
    branchId?: string,
    actor: ManagerGroupActorContext = {},
  ): Promise<ApiSuccess<ManagerGroupOptionsPayload>> {
    const validLibraryId = assertGrpUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedGrpBranch(branchId, actor);
    const scopedActor: ManagerGroupActorContext = { ...actor, actorBranchId: resolveScopedGrpBranch(undefined, actor) };
    const ds = assertGrpDb(this.dataSource);
    return runGrpOp(async () => ({
      success: true, message: MANAGER_GROUP_ADMISSION_MESSAGES.OPTIONS_LOADED,
      data: await this.repository.getGroupOptions(ds.manager, validLibraryId, scopedBranchId, scopedActor),
      requestId: resolveGrpRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }
}
