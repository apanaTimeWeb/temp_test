// RESPONSIBILITY: Service orchestrating new admissions with branch scope, date/mode guards, and tenant date.
// FLOW: controllers -> ManagerMembersNewAdmissionService -> guard helper -> repository

import { HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

import {
  MANAGER_NEW_ADMISSION_LIMITS,
  MANAGER_NEW_ADMISSION_MESSAGES,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import { ManagerNewAdmissionValidationException } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';
import {
  readMemberDocumentFile,
  readMemberPhotoFile,
  saveMemberDocumentTx,
  saveMemberPhotoTx,
  type UploadedAdmissionFileLike,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-upload.helper.js';
import { fetchAdmissionEnquiryPrefill } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-enquiry.helper.js';
import { ManagerMembersNewAdmissionRepository } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission.repository.js';
import {
  assertAdmDb,
  assertAdmUuid,
  assertValidAdmDate,
  normalizeAdmPaymentMode,
  resolveAdmRequestId,
  resolveScopedAdmBranch,
  runAdmOp,
  sanitizeAdmText,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-services/manager-members-new-admission-guard.helper.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerNewAdmissionCouponValidationDomain,
  ManagerNewAdmissionEnquiryPrefillDomain,
  ManagerNewAdmissionMemberDomain,
  ManagerNewAdmissionOptionsDomain,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-domain/manager-members-new-admission.domain.js';
import type {
  CreateManagerNewAdmissionDto,
  ManagerNewAdmissionValidateCouponQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.js';
import type { ManagerAdmissionActorContext } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-types/manager-members-new-admission.types.js';

/** manager-members-new-admission.service implementation. */
@Injectable()
export class ManagerMembersNewAdmissionService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersNewAdmissionRepository,
    @Inject(CoreQuotaPolicyService) private readonly quotaPolicy: CoreQuotaPolicyService,
  ) {}

  async getOptions(
    libraryId?: string,
    branchId?: string,
    actor: ManagerAdmissionActorContext = {},
  ): Promise<ApiSuccess<ManagerNewAdmissionOptionsDomain>> {
    const validLibraryId = assertAdmUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedAdmBranch(branchId, actor);
    if (!scopedBranchId) throw new ManagerNewAdmissionValidationException('Valid branchId UUID is required');
    const ds = assertAdmDb(this.dataSource);
    return runAdmOp(async () => ({
      success: true, message: MANAGER_NEW_ADMISSION_MESSAGES.OPTIONS_LOADED,
      data: await this.repository.getAdmissionOptions(ds.manager, validLibraryId, scopedBranchId),
      requestId: resolveAdmRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async validateCoupon(
    libraryId: string | undefined,
    query: ManagerNewAdmissionValidateCouponQueryDto,
    actor: ManagerAdmissionActorContext = {},
  ): Promise<ApiSuccess<ManagerNewAdmissionCouponValidationDomain>> {
    const validLibraryId = assertAdmUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedAdmBranch(query.branchId, actor);
    const code = sanitizeAdmText(query.code, MANAGER_NEW_ADMISSION_LIMITS.COUPON_CODE_MAX);
    if (!code) throw new ManagerNewAdmissionValidationException('Coupon code is required');
    const ds = assertAdmDb(this.dataSource);
    return runAdmOp(async () => {
      const businessDate = await this.repository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      return {
        success: true, message: MANAGER_NEW_ADMISSION_MESSAGES.COUPON_VALID,
        data: await this.repository.validateCoupon(ds.manager, validLibraryId, { ...query, code, branchId: scopedBranchId }, false, businessDate),
        requestId: resolveAdmRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async admitMember(
    libraryId: string | undefined,
    dto: CreateManagerNewAdmissionDto,
    actor: ManagerAdmissionActorContext = {},
  ): Promise<ApiSuccess<ManagerNewAdmissionMemberDomain>> {
    const validLibraryId = assertAdmUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedAdmBranch(dto.branchId, actor);
    if (!scopedBranchId) throw new ManagerNewAdmissionValidationException('Valid branchId UUID is required');
    const paymentMode = normalizeAdmPaymentMode(dto.paymentMode);
    const dob = assertValidAdmDate(dto.dob, 'dob');
    const promiseDueDate = assertValidAdmDate(dto.promiseDueDate, 'promiseDueDate');
    const fullName = sanitizeAdmText(dto.fullName, MANAGER_NEW_ADMISSION_LIMITS.NAME_MAX);
    if (!fullName) throw new ManagerNewAdmissionValidationException('Valid fullName is required');
    const sanitizedDto: CreateManagerNewAdmissionDto = {
      ...dto,
      branchId: scopedBranchId,
      fullName,
      paymentMode,
      dob,
      promiseDueDate,
      address: sanitizeAdmText(dto.address, MANAGER_NEW_ADMISSION_LIMITS.ADDRESS_MAX),
      department: sanitizeAdmText(dto.department, MANAGER_NEW_ADMISSION_LIMITS.DEPARTMENT_MAX),
      gender: sanitizeAdmText(dto.gender, MANAGER_NEW_ADMISSION_LIMITS.GENDER_MAX),
      category: sanitizeAdmText(dto.category, MANAGER_NEW_ADMISSION_LIMITS.CATEGORY_MAX),
      promiseRemarks: sanitizeAdmText(dto.promiseRemarks, MANAGER_NEW_ADMISSION_LIMITS.REMARK_MAX),
      referredBy: sanitizeAdmText(dto.referredBy, MANAGER_NEW_ADMISSION_LIMITS.NAME_MAX),
      couponCode: sanitizeAdmText(dto.couponCode, MANAGER_NEW_ADMISSION_LIMITS.COUPON_CODE_MAX),
    };
    const scopedActor: ManagerAdmissionActorContext = { ...actor, actorBranchId: resolveScopedAdmBranch(undefined, actor) };
    const ds = assertAdmDb(this.dataSource);
    return runAdmOp(async () => {
      const data = await ds.transaction(async (em) => {
        await this.quotaPolicy.assertCanCreate({ executor: em, libraryId: validLibraryId, resource: 'MEMBERS', delta: 1 });
        const businessDate = await this.repository.resolveTenantBusinessDate(em, validLibraryId);
        if (dob && dob > businessDate) {
          throw new ManagerNewAdmissionValidationException('Date of birth cannot be in the future');
        }
        if (promiseDueDate && promiseDueDate < businessDate) {
          throw new ManagerNewAdmissionValidationException('Promise due date cannot be in the past');
        }
        if ((dto.dueFeeMinor ?? 0) > 0 && !promiseDueDate) {
          throw new ManagerNewAdmissionValidationException('Promise due date is required when there is a pending due fee');
        }
        return this.repository.admitMember(em, validLibraryId, sanitizedDto, undefined, scopedActor, businessDate);
      });
      return {
        success: true, message: MANAGER_NEW_ADMISSION_MESSAGES.ADMITTED,
        data, requestId: resolveAdmRequestId(actor), statusCode: HttpStatus.CREATED,
      };
    });
  }

  async getEnquiryPrefill(
    libraryId: string | undefined,
    enquiryId: string,
    actor: ManagerAdmissionActorContext = {},
  ): Promise<ApiSuccess<ManagerNewAdmissionEnquiryPrefillDomain>> {
    const validLibraryId = assertAdmUuid(libraryId, 'libraryId');
    const validEnquiryId = assertAdmUuid(enquiryId, 'enquiryId');
    const scopedActor: ManagerAdmissionActorContext = { ...actor, actorBranchId: resolveScopedAdmBranch(undefined, actor) };
    const ds = assertAdmDb(this.dataSource);
    return runAdmOp(async () => ({
      success: true,
      message: 'Enquiry prefill loaded.',
      data: await fetchAdmissionEnquiryPrefill(ds.manager, validLibraryId, validEnquiryId, scopedActor),
      requestId: resolveAdmRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }

  async getBranchContext(
    libraryId?: string,
    actor: ManagerAdmissionActorContext = {},
  ): Promise<ApiSuccess<{ branchId: string | null; branchName: string | null }>> {
    const validLibraryId = assertAdmUuid(libraryId, 'libraryId');
    const scopedActor: ManagerAdmissionActorContext = { ...actor, actorBranchId: resolveScopedAdmBranch(undefined, actor) };
    const ds = assertAdmDb(this.dataSource);
    return runAdmOp(async () => ({
      success: true, message: MANAGER_NEW_ADMISSION_MESSAGES.BRANCH_CONTEXT,
      data: await this.repository.getBranchContext(ds.manager, validLibraryId, scopedActor),
      requestId: resolveAdmRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async uploadMemberPhoto(
    libraryId: string | undefined,
    memberId: string,
    file: UploadedAdmissionFileLike | undefined,
    actor: ManagerAdmissionActorContext = {},
  ): Promise<ApiSuccess<{ memberId: string; storageKey: string; mimeType: string; sizeBytes: number }>> {
    const validLibraryId = assertAdmUuid(libraryId, 'libraryId');
    const validMemberId = assertAdmUuid(memberId, 'memberId');
    const scopedActor: ManagerAdmissionActorContext = { ...actor, actorBranchId: resolveScopedAdmBranch(undefined, actor) };
    const ds = assertAdmDb(this.dataSource);
    return runAdmOp(async () => ({
      success: true, message: MANAGER_NEW_ADMISSION_MESSAGES.PHOTO_UPLOADED,
      data: await ds.transaction((em) => saveMemberPhotoTx(em, validLibraryId, validMemberId, file, scopedActor)),
      requestId: resolveAdmRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async uploadMemberDocument(
    libraryId: string | undefined,
    memberId: string,
    file: UploadedAdmissionFileLike | undefined,
    meta: { readonly id?: string; readonly type?: string; readonly number?: string },
    actor: ManagerAdmissionActorContext = {},
  ): Promise<ApiSuccess<{ memberId: string; document: Record<string, string | number> }>> {
    const validLibraryId = assertAdmUuid(libraryId, 'libraryId');
    const validMemberId = assertAdmUuid(memberId, 'memberId');
    const scopedActor: ManagerAdmissionActorContext = { ...actor, actorBranchId: resolveScopedAdmBranch(undefined, actor) };
    const ds = assertAdmDb(this.dataSource);
    return runAdmOp(async () => ({
      success: true, message: MANAGER_NEW_ADMISSION_MESSAGES.DOCUMENT_UPLOADED,
      data: await ds.transaction((em) => saveMemberDocumentTx(em, validLibraryId, validMemberId, file, meta, scopedActor)),
      requestId: resolveAdmRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async downloadMemberPhoto(libraryId: string | undefined, memberId: string, actor: ManagerAdmissionActorContext = {}) {
    const validLibraryId = assertAdmUuid(libraryId, 'libraryId');
    const validMemberId = assertAdmUuid(memberId, 'memberId');
    const scopedActor: ManagerAdmissionActorContext = { ...actor, actorBranchId: resolveScopedAdmBranch(undefined, actor) };
    const ds = assertAdmDb(this.dataSource);
    return runAdmOp(() => readMemberPhotoFile(ds.manager, validLibraryId, validMemberId, scopedActor));
  }

  async downloadMemberDocument(libraryId: string | undefined, memberId: string, docId: string, actor: ManagerAdmissionActorContext = {}) {
    const validLibraryId = assertAdmUuid(libraryId, 'libraryId');
    const validMemberId = assertAdmUuid(memberId, 'memberId');
    const safeDocId = sanitizeAdmText(docId, 64);
    if (!safeDocId || !/^[a-zA-Z0-9._-]+$/.test(safeDocId)) {
      throw new ManagerNewAdmissionValidationException('Valid docId is required');
    }
    const scopedActor: ManagerAdmissionActorContext = { ...actor, actorBranchId: resolveScopedAdmBranch(undefined, actor) };
    const ds = assertAdmDb(this.dataSource);
    return runAdmOp(() => readMemberDocumentFile(ds.manager, validLibraryId, validMemberId, safeDocId, scopedActor));
  }
}
