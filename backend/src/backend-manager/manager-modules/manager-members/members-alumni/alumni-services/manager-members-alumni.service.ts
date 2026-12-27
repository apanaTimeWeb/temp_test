// RESPONSIBILITY: Service orchestrating alumni reads, active members lookup, archival, and soft delete.
// FLOW: controllers -> ManagerMembersAlumniService -> read/write repositories -> ApiSuccess envelope

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_MEMBERS_ALUMNI_LIMITS,
  MANAGER_MEMBERS_ALUMNI_MESSAGES,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';
import {
  ManagerMembersAlumniNotFoundException,
  ManagerMembersAlumniValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-exceptions/manager-members-alumni.exceptions.js';
import { ManagerMembersAlumniReadRepository } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-read.repository.js';
import { ManagerMembersAlumniRepository } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni.repository.js';
import {
  assertAlumniDb,
  assertAlumniUuid,
  assertValidAlumniDate,
  normalizeAlumniCurrentStatus,
  normalizeAlumniDepositStatus,
  resolveAlumniRequestId,
  resolveScopedAlumniBranch,
  runAlumniOp,
  sanitizeAlumniText,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-services/manager-members-alumni-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';
import type {
  CreateManagerAlumniRecordDto,
  ManagerMembersAlumniListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-dto/manager-members-alumni.dto.js';
import type {
  ManagerAlumniActiveMemberItem,
  ManagerAlumniActorContext,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-types/manager-members-alumni.types.js';

@Injectable()
export class ManagerMembersAlumniService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepo: ManagerMembersAlumniReadRepository,
    private readonly repository: ManagerMembersAlumniRepository,
  ) {}

  async listAlumni(
    libraryId?: string,
    query: ManagerMembersAlumniListQueryDto = {},
    actor: ManagerAlumniActorContext = {},
  ): Promise<ApiSuccess<ManagerMembersAlumniDomain[]>> {
    const validLibraryId = assertAlumniUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedAlumniBranch(query.branchId, actor);
    const ds = assertAlumniDb(this.dataSource);
    return runAlumniOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerMembersAlumniNotFoundException('Branch not found');
      }
      const yearNum = query.year && /^\d{4}$/.test(query.year) ? Number(query.year) : undefined;
      const statusVal = query.status && query.status.trim().toUpperCase() !== 'ALL' ? normalizeAlumniCurrentStatus(query.status) : undefined;
      const res = await this.readRepo.listAlumni(ds.manager, validLibraryId, {
        branchId: scopedBranchId,
        search: sanitizeAlumniText(query.search, MANAGER_MEMBERS_ALUMNI_LIMITS.SEARCH_MAX),
        year: yearNum,
        status: statusVal,
        examStatus: query.examStatus,
        page: query.page,
        limit: query.limit,
      });
      return {
        success: true, message: MANAGER_MEMBERS_ALUMNI_MESSAGES.ALUMNI_LISTED, data: res.items,
        meta: { ...buildPaginationMeta(res.total, res.page, res.limit), ...(res.summary ? { summary: res.summary } : {}) },
        requestId: resolveAlumniRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async listActiveMembers(
    libraryId?: string,
    branchId?: string,
    actor: ManagerAlumniActorContext = {},
    opts?: { search?: string; page?: number; limit?: number },
  ): Promise<ApiSuccess<ManagerAlumniActiveMemberItem[]>> {
    const validLibraryId = assertAlumniUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedAlumniBranch(branchId, actor);
    const ds = assertAlumniDb(this.dataSource);
    return runAlumniOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerMembersAlumniNotFoundException('Branch not found');
      }
      return {
        success: true, message: MANAGER_MEMBERS_ALUMNI_MESSAGES.ACTIVE_MEMBERS_LISTED,
        data: await this.readRepo.listActiveMembers(ds.manager, validLibraryId, scopedBranchId, opts),
        requestId: resolveAlumniRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async createAlumniRecord(
    libraryId: string | undefined,
    dto: CreateManagerAlumniRecordDto,
    actor: ManagerAlumniActorContext = {},
  ): Promise<ApiSuccess<ManagerMembersAlumniDomain>> {
    const validLibraryId = assertAlumniUuid(libraryId, 'libraryId');
    const memberId = assertAlumniUuid(dto.memberId, 'memberId');
    const leftDate = assertValidAlumniDate(dto.leftDate, 'leftDate');
    const duration = sanitizeAlumniText(dto.duration, MANAGER_MEMBERS_ALUMNI_LIMITS.DURATION_MAX);
    const exam = sanitizeAlumniText(dto.exam, MANAGER_MEMBERS_ALUMNI_LIMITS.EXAM_MAX);
    if (!duration || !exam) throw new ManagerMembersAlumniValidationException('Valid duration and exam are required');
    const scopedActor: ManagerAlumniActorContext = { ...actor, actorBranchId: resolveScopedAlumniBranch(undefined, actor) };
    const ds = assertAlumniDb(this.dataSource);
    return runAlumniOp(async () => ({
      success: true, message: MANAGER_MEMBERS_ALUMNI_MESSAGES.ALUMNI_RECORDED,
      data: await ds.transaction((em) => this.repository.archiveMemberAsAlumni(em, validLibraryId, {
        memberId, leftDate, duration, exam,
        currentStatus: normalizeAlumniCurrentStatus(dto.currentStatus),
        designation: sanitizeAlumniText(dto.designation, MANAGER_MEMBERS_ALUMNI_LIMITS.DESIGNATION_MAX) ?? null,
        testimonial: sanitizeAlumniText(dto.testimonial, MANAGER_MEMBERS_ALUMNI_LIMITS.TESTIMONIAL_MAX) ?? null,
        depositSettlementStatus: normalizeAlumniDepositStatus(dto.depositSettlementStatus),
        depositAmountMinor: dto.depositAmountMinor ?? 0,
      }, scopedActor)),
      requestId: resolveAlumniRequestId(actor), statusCode: HttpStatus.CREATED,
    }));
  }

  async deleteAlumniRecord(
    libraryId: string | undefined,
    id: string,
    actor: ManagerAlumniActorContext = {},
  ): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = assertAlumniUuid(libraryId, 'libraryId');
    const validId = assertAlumniUuid(id, 'id');
    const scopedActor: ManagerAlumniActorContext = { ...actor, actorBranchId: resolveScopedAlumniBranch(undefined, actor) };
    const ds = assertAlumniDb(this.dataSource);
    return runAlumniOp(async () => ({
      success: true, message: MANAGER_MEMBERS_ALUMNI_MESSAGES.ALUMNI_DELETED,
      data: await ds.transaction((em) => this.repository.deleteAlumniRecord(em, validLibraryId, validId, scopedActor)),
      requestId: resolveAlumniRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }
}
