// RESPONSIBILITY: Service orchestrating manager CRM enquiries with branch scope, guards, and envelopes.
// FLOW: controllers -> ManagerMembersEnquiriesService -> guard helper -> ManagerMembersEnquiriesRepository

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_MEMBERS_ENQUIRIES_LIMITS,
  MANAGER_MEMBERS_ENQUIRIES_MESSAGES,
  MANAGER_MEMBERS_ENQUIRY_PHONE_RE,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';
import type { EnquiryBranchContextResult } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries-checks.helper.js';
import {
  ManagerMembersEnquiriesNotFoundException,
  ManagerMembersEnquiriesValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-exceptions/manager-members-enquiries.exceptions.js';
import { ManagerMembersEnquiriesRepository } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries.repository.js';
import {
  assertEnqDb,
  assertEnqUuid,
  assertValidEnqDate,
  normalizeEnqStatus,
  resolveEnqRequestId,
  resolveScopedEnqBranch,
  runEnqOp,
  sanitizeEnqText,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-services/manager-members-enquiries-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerEnquiryDomain } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';
import type {
  AddManagerEnquiryFollowUpDto,
  CreateManagerEnquiryDto,
  ManagerEnquiriesListQueryDto,
  UpdateManagerEnquiryStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-dto/manager-members-enquiries.dto.js';
import type { ManagerEnquiryActorContext } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-types/manager-members-enquiries.types.js';

/** manager-members-enquiries.service implementation. */
@Injectable()
export class ManagerMembersEnquiriesService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersEnquiriesRepository,
  ) {}

  async listBranchShifts(
    libraryId: string | undefined,
    branchId?: string,
    actor: ManagerEnquiryActorContext = {},
  ): Promise<ApiSuccess<Array<{ id: string; name: string; startTime: string; endTime: string }>>> {
    const validLibraryId = assertEnqUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedEnqBranch(branchId, actor);
    const ds = assertEnqDb(this.dataSource);
    return runEnqOp(async () => ({
      success: true, message: MANAGER_MEMBERS_ENQUIRIES_MESSAGES.LISTED,
      data: await this.repository.listBranchShifts(ds.manager, validLibraryId, scopedBranchId),
      requestId: resolveEnqRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async listEnquiries(
    libraryId: string | undefined,
    query: ManagerEnquiriesListQueryDto,
    actor: ManagerEnquiryActorContext = {},
  ): Promise<ApiSuccess<ManagerEnquiryDomain[]>> {
    const validLibraryId = assertEnqUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedEnqBranch(query.branchId, actor);
    const status = normalizeEnqStatus(query.status);
    const search = sanitizeEnqText(query.search, MANAGER_MEMBERS_ENQUIRIES_LIMITS.SEARCH_MAX);
    const dateFrom = query.dateFrom ? assertValidEnqDate(query.dateFrom, 'dateFrom') : undefined;
    const dateTo = query.dateTo ? assertValidEnqDate(query.dateTo, 'dateTo') : undefined;
    if (dateFrom && dateTo && dateFrom > dateTo) {
      throw new ManagerMembersEnquiriesValidationException('dateFrom must be on or before dateTo');
    }
    const ds = assertEnqDb(this.dataSource);
    return runEnqOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerMembersEnquiriesNotFoundException('Branch not found');
      }
      const { items, total, page, limit } = await this.repository.listEnquiries(ds.manager, validLibraryId, {
        branchId: scopedBranchId, status, search, dateFrom, dateTo, page: query.page, limit: query.limit,
      });
      return {
        success: true, message: MANAGER_MEMBERS_ENQUIRIES_MESSAGES.LISTED, data: items,
        meta: buildPaginationMeta(total, page, limit), requestId: resolveEnqRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async getEnquiryById(libraryId: string | undefined, id: string, actor: ManagerEnquiryActorContext = {}): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validLibraryId = assertEnqUuid(libraryId, 'libraryId');
    const validId = assertEnqUuid(id, 'id');
    const scopedActor: ManagerEnquiryActorContext = { ...actor, actorBranchId: resolveScopedEnqBranch(undefined, actor) };
    const ds = assertEnqDb(this.dataSource);
    return runEnqOp(async () => ({
      success: true, message: MANAGER_MEMBERS_ENQUIRIES_MESSAGES.LOADED,
      data: await this.repository.getEnquiryById(ds.manager, validLibraryId, validId, scopedActor),
      requestId: resolveEnqRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async createEnquiry(libraryId: string | undefined, dto: CreateManagerEnquiryDto, actor: ManagerEnquiryActorContext = {}): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validLibraryId = assertEnqUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedEnqBranch(dto.branchId, actor);
    const name = sanitizeEnqText(dto.name, MANAGER_MEMBERS_ENQUIRIES_LIMITS.NAME_MAX);
    const phone = dto.phone?.trim();
    if (!name || !phone || !MANAGER_MEMBERS_ENQUIRY_PHONE_RE.test(phone)) {
      throw new ManagerMembersEnquiriesValidationException('Valid name and 10-digit Indian mobile number (starting with 6-9) are required');
    }
    const scopedActor: ManagerEnquiryActorContext = { ...actor, actorBranchId: resolveScopedEnqBranch(undefined, actor) };
    const ds = assertEnqDb(this.dataSource);
    return runEnqOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.repository.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.createEnquiry(em, validLibraryId, {
          branchId: scopedBranchId, name, phone, businessDate,
          preferredShift: sanitizeEnqText(dto.preferredShift, MANAGER_MEMBERS_ENQUIRIES_LIMITS.SHIFT_MAX) ?? null,
          source: sanitizeEnqText(dto.source, MANAGER_MEMBERS_ENQUIRIES_LIMITS.SOURCE_MAX) ?? 'Walk-In',
          handledBy: sanitizeEnqText(dto.handledBy, MANAGER_MEMBERS_ENQUIRIES_LIMITS.STAFF_NAME_MAX) ?? actor.actorRole ?? 'Manager',
          notes: sanitizeEnqText(dto.notes, MANAGER_MEMBERS_ENQUIRIES_LIMITS.NOTES_MAX) ?? null,
        }, scopedActor);
      });
      return {
        success: true, message: MANAGER_MEMBERS_ENQUIRIES_MESSAGES.CREATED,
        data, requestId: resolveEnqRequestId(actor), statusCode: HttpStatus.CREATED,
      };
    });
  }

  async addFollowUp(libraryId: string | undefined, id: string, dto: AddManagerEnquiryFollowUpDto, actor: ManagerEnquiryActorContext = {}): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validLibraryId = assertEnqUuid(libraryId, 'libraryId');
    const validId = assertEnqUuid(id, 'id');
    const date = assertValidEnqDate(dto.date, 'date');
    const remark = sanitizeEnqText(dto.remark, MANAGER_MEMBERS_ENQUIRIES_LIMITS.NOTES_MAX);
    if (!remark) throw new ManagerMembersEnquiriesValidationException('Follow-up remark is required');
    const scopedActor: ManagerEnquiryActorContext = { ...actor, actorBranchId: resolveScopedEnqBranch(undefined, actor) };
    const ds = assertEnqDb(this.dataSource);
    return runEnqOp(async () => ({
      success: true, message: MANAGER_MEMBERS_ENQUIRIES_MESSAGES.FOLLOW_UP_ADDED,
      data: await ds.transaction((em) => this.repository.addFollowUp(em, validLibraryId, validId, {
        date, remark, byStaffName: sanitizeEnqText(dto.byStaffName, MANAGER_MEMBERS_ENQUIRIES_LIMITS.STAFF_NAME_MAX) ?? 'Manager',
      }, scopedActor)),
      requestId: resolveEnqRequestId(actor), statusCode: HttpStatus.CREATED,
    }));
  }

  async updateStatus(libraryId: string | undefined, id: string, dto: UpdateManagerEnquiryStatusDto, actor: ManagerEnquiryActorContext = {}): Promise<ApiSuccess<ManagerEnquiryDomain>> {
    const validLibraryId = assertEnqUuid(libraryId, 'libraryId');
    const validId = assertEnqUuid(id, 'id');
    const status = normalizeEnqStatus(dto.status);
    if (!status) throw new ManagerMembersEnquiriesValidationException('Valid enquiry status is required');
    const scopedActor: ManagerEnquiryActorContext = { ...actor, actorBranchId: resolveScopedEnqBranch(undefined, actor) };
    const ds = assertEnqDb(this.dataSource);
    return runEnqOp(async () => ({
      success: true, message: MANAGER_MEMBERS_ENQUIRIES_MESSAGES.STATUS_UPDATED,
      data: await ds.transaction((em) => this.repository.updateStatus(em, validLibraryId, validId, {
        status, reason: sanitizeEnqText(dto.reason, MANAGER_MEMBERS_ENQUIRIES_LIMITS.REASON_MAX) ?? null,
      }, scopedActor)),
      requestId: resolveEnqRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async bulkDeleteEnquiries(libraryId: string | undefined, ids: string[], actor: ManagerEnquiryActorContext = {}): Promise<ApiSuccess<{ deletedIds: string[]; count: number }>> {
    const validLibraryId = assertEnqUuid(libraryId, 'libraryId');
    if (!Array.isArray(ids) || ids.length === 0 || ids.length > MANAGER_MEMBERS_ENQUIRIES_LIMITS.BULK_DELETE_MAX) {
      throw new ManagerMembersEnquiriesValidationException('Provide between 1 and 100 enquiry IDs');
    }
    const validIds = Array.from(new Set(ids.map((item) => assertEnqUuid(item, 'id'))));
    const scopedActor: ManagerEnquiryActorContext = { ...actor, actorBranchId: resolveScopedEnqBranch(undefined, actor) };
    const ds = assertEnqDb(this.dataSource);
    return runEnqOp(async () => ({
      success: true, message: MANAGER_MEMBERS_ENQUIRIES_MESSAGES.DELETED,
      data: await ds.transaction((em) => this.repository.softDeleteEnquiries(em, validLibraryId, validIds, scopedActor)),
      requestId: resolveEnqRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async deleteEnquiry(libraryId: string | undefined, id: string, actor: ManagerEnquiryActorContext = {}): Promise<ApiSuccess<{ deletedIds: string[]; count: number }>> {
    const validLibraryId = assertEnqUuid(libraryId, 'libraryId');
    const validId = assertEnqUuid(id, 'id');
    const scopedActor: ManagerEnquiryActorContext = { ...actor, actorBranchId: resolveScopedEnqBranch(undefined, actor) };
    const ds = assertEnqDb(this.dataSource);
    return runEnqOp(async () => ({
      success: true, message: MANAGER_MEMBERS_ENQUIRIES_MESSAGES.DELETED,
      data: await ds.transaction((em) => this.repository.softDeleteEnquiries(em, validLibraryId, [validId], scopedActor, true)),
      requestId: resolveEnqRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async getBranchContext(libraryId: string | undefined, actor: ManagerEnquiryActorContext = {}): Promise<ApiSuccess<EnquiryBranchContextResult>> {
    const validLibraryId = assertEnqUuid(libraryId, 'libraryId');
    const scopedActor: ManagerEnquiryActorContext = { ...actor, actorBranchId: resolveScopedEnqBranch(undefined, actor) };
    const ds = assertEnqDb(this.dataSource);
    return runEnqOp(async () => ({
      success: true, message: MANAGER_MEMBERS_ENQUIRIES_MESSAGES.BRANCH_CONTEXT,
      data: await this.repository.getBranchContext(ds.manager, validLibraryId, scopedActor),
      requestId: resolveEnqRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }
}
