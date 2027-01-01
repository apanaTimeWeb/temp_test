// RESPONSIBILITY: Service orchestrating directory reads, bounded formula-safe CSV, profile/status, and graduation.
// FLOW: controllers -> ManagerMembersDirectoryService -> read/write repositories -> ApiSuccess envelope

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_MEMBERS_DIRECTORY_LIMITS,
  MANAGER_MEMBERS_DIRECTORY_MESSAGES,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import {
  ManagerMembersDirectoryNotFoundException,
  ManagerMembersDirectoryValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';
import { ManagerMembersDirectoryReadRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-read.repository.js';
import { ManagerMembersDirectoryRepository } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory.repository.js';
import {
  assertDirDb,
  assertDirUuid,
  assertValidDirDate,
  escapeDirCsvCell,
  normalizeDirStatus,
  resolveDirRequestId,
  resolveScopedDirBranch,
  runDirOp,
  sanitizeDirText,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-services/manager-members-directory-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMembersDirectoryDomain } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain.js';
import type {
  GraduateManagerMemberDto,
  ManagerMembersDirectoryListQueryDto,
  UpdateManagerMemberProfileDto,
  UpdateManagerMemberStatusDto,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.js';
import type {
  ManagerDirectoryActorContext,
  ManagerDirectoryEditOptions,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types.js';

@Injectable()
export class ManagerMembersDirectoryService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepo: ManagerMembersDirectoryReadRepository,
    private readonly repository: ManagerMembersDirectoryRepository,
  ) {}

  async listMembers(
    libraryId: string | undefined,
    query: ManagerMembersDirectoryListQueryDto,
    actor: ManagerDirectoryActorContext = {},
  ): Promise<ApiSuccess<ManagerMembersDirectoryDomain[]>> {
    const validLibraryId = assertDirUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedDirBranch(query.branchId, actor);
    const status = normalizeDirStatus(query.status);
    const joinDateFrom = assertValidDirDate(query.joinDateFrom, 'joinDateFrom') ?? undefined;
    const joinDateTo = assertValidDirDate(query.joinDateTo, 'joinDateTo') ?? undefined;
    if (joinDateFrom && joinDateTo && joinDateFrom > joinDateTo) {
      throw new ManagerMembersDirectoryValidationException('joinDateFrom must not be after joinDateTo');
    }
    const ds = assertDirDb(this.dataSource);
    return runDirOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerMembersDirectoryNotFoundException('Branch not found');
      }
      const res = await this.readRepo.listMembers(ds.manager, validLibraryId, {
        branchId: scopedBranchId, status, search: sanitizeDirText(query.search, MANAGER_MEMBERS_DIRECTORY_LIMITS.SEARCH_MAX),
        plan: sanitizeDirText(query.plan, 120), shift: sanitizeDirText(query.shift, 120),
        gender: sanitizeDirText(query.gender, 24), expiringWithinDays: query.expiringWithinDays,
        joinDateFrom, joinDateTo, page: query.page, limit: query.limit,
      });
      return {
        success: true, message: MANAGER_MEMBERS_DIRECTORY_MESSAGES.LISTED, data: res.items,
        meta: { ...buildPaginationMeta(res.total, res.page, res.limit), ...(res.summary ? { summary: res.summary } : {}) },
        requestId: resolveDirRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerMembersDirectoryListQueryDto,
    actor: ManagerDirectoryActorContext = {},
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number; truncated: boolean }>> {
    const validLibraryId = assertDirUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedDirBranch(query.branchId, actor);
    const status = normalizeDirStatus(query.status);
    const search = sanitizeDirText(query.search, MANAGER_MEMBERS_DIRECTORY_LIMITS.SEARCH_MAX);
    const plan = sanitizeDirText(query.plan, 120);
    const shift = sanitizeDirText(query.shift, 120);
    const gender = sanitizeDirText(query.gender, 24);
    const joinDateFrom = assertValidDirDate(query.joinDateFrom, 'joinDateFrom') ?? undefined;
    const joinDateTo = assertValidDirDate(query.joinDateTo, 'joinDateTo') ?? undefined;
    if (joinDateFrom && joinDateTo && joinDateFrom > joinDateTo) {
      throw new ManagerMembersDirectoryValidationException('joinDateFrom must not be after joinDateTo');
    }
    const ds = assertDirDb(this.dataSource);
    return runDirOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerMembersDirectoryNotFoundException('Branch not found');
      }
      const businessDate = await this.readRepo.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const collected: ManagerMembersDirectoryDomain[] = [];
      let totalAvailable = 0;
      let page = 1;
      while (collected.length < MANAGER_MEMBERS_DIRECTORY_LIMITS.EXPORT_MAX_ROWS) {
        const chunk = await this.readRepo.listMembers(ds.manager, validLibraryId, {
          branchId: scopedBranchId, status, search, plan, shift, gender,
          expiringWithinDays: query.expiringWithinDays, joinDateFrom, joinDateTo, page, limit: MANAGER_MEMBERS_DIRECTORY_LIMITS.LIST_LIMIT_MAX,
        }, false);
        totalAvailable = chunk.total;
        collected.push(...chunk.items);
        if (chunk.items.length < MANAGER_MEMBERS_DIRECTORY_LIMITS.LIST_LIMIT_MAX || collected.length >= chunk.total) break;
        page += 1;
      }
      const rows = collected.slice(0, MANAGER_MEMBERS_DIRECTORY_LIMITS.EXPORT_MAX_ROWS);
      const truncated = totalAvailable > rows.length;
      const header = ['Smart ID', 'Name', 'Phone', 'Email', 'Status', 'Seat', 'Shift', 'Join Date', 'Expiry Date'].join(',');
      const lines = rows.map((r) => [
        escapeDirCsvCell(r.smartId), escapeDirCsvCell(r.name), escapeDirCsvCell(r.phone), escapeDirCsvCell(r.email),
        escapeDirCsvCell(r.status), escapeDirCsvCell(r.seat ?? ''), escapeDirCsvCell(r.shift ?? ''),
        escapeDirCsvCell(r.joinDate), escapeDirCsvCell(r.expiryDate),
      ].join(','));
      return {
        success: true, message: MANAGER_MEMBERS_DIRECTORY_MESSAGES.EXPORTED,
        data: { filename: `manager-members-${businessDate}.csv`, csv: [header, ...lines].join('\n'), count: rows.length, truncated },
        requestId: resolveDirRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async getMemberById(libraryId: string | undefined, id: string, actor: ManagerDirectoryActorContext = {}): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    const validLibraryId = assertDirUuid(libraryId, 'libraryId');
    const validId = assertDirUuid(id, 'id');
    const scopedActor: ManagerDirectoryActorContext = { ...actor, actorBranchId: resolveScopedDirBranch(undefined, actor) };
    const ds = assertDirDb(this.dataSource);
    return runDirOp(async () => ({
      success: true, message: MANAGER_MEMBERS_DIRECTORY_MESSAGES.DETAIL_LOADED,
      data: await this.readRepo.getMemberById(ds.manager, validLibraryId, validId, scopedActor),
      requestId: resolveDirRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async downloadMemberPhoto(libraryId: string | undefined, id: string, actor: ManagerDirectoryActorContext = {}): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
    const validLibraryId = assertDirUuid(libraryId, 'libraryId');
    const validId = assertDirUuid(id, 'id');
    const scopedActor: ManagerDirectoryActorContext = { ...actor, actorBranchId: resolveScopedDirBranch(undefined, actor) };
    const ds = assertDirDb(this.dataSource);
    return runDirOp(() => this.readRepo.readMemberPhoto(ds.manager, validLibraryId, validId, scopedActor));
  }

  async getEditOptions(libraryId?: string, branchId?: string, actor: ManagerDirectoryActorContext = {}, includeMemberId?: string): Promise<ApiSuccess<ManagerDirectoryEditOptions>> {
    const validLibraryId = assertDirUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedDirBranch(branchId, actor);
    const validIncludeId = includeMemberId ? assertDirUuid(includeMemberId, 'includeMemberId') : undefined;
    const ds = assertDirDb(this.dataSource);
    return runDirOp(async () => {
      if (scopedBranchId && !(await this.readRepo.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerMembersDirectoryNotFoundException('Branch not found');
      }
      return {
        success: true, message: MANAGER_MEMBERS_DIRECTORY_MESSAGES.EDIT_OPTIONS_LOADED,
        data: await this.readRepo.getEditOptions(ds.manager, validLibraryId, scopedBranchId, validIncludeId),
        requestId: resolveDirRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async updateMemberStatus(libraryId: string | undefined, id: string, dto: UpdateManagerMemberStatusDto, actor: ManagerDirectoryActorContext = {}): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    const validLibraryId = assertDirUuid(libraryId, 'libraryId');
    const validId = assertDirUuid(id, 'id');
    const status = normalizeDirStatus(dto.status);
    if (!status) throw new ManagerMembersDirectoryValidationException('Valid status is required');
    const expiryDate = assertValidDirDate(dto.expiryDate, 'expiryDate');
    const scopedActor: ManagerDirectoryActorContext = { ...actor, actorBranchId: resolveScopedDirBranch(undefined, actor) };
    const ds = assertDirDb(this.dataSource);
    return runDirOp(async () => ({
      success: true, message: MANAGER_MEMBERS_DIRECTORY_MESSAGES.STATUS_UPDATED,
      data: await ds.transaction((em) => this.repository.updateMemberStatus(em, validLibraryId, validId, { status, expiryDate, releaseSeat: Boolean(dto.releaseSeat) }, scopedActor)),
      requestId: resolveDirRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async updateMemberProfile(libraryId: string | undefined, id: string, dto: UpdateManagerMemberProfileDto, actor: ManagerDirectoryActorContext = {}): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    const validLibraryId = assertDirUuid(libraryId, 'libraryId');
    const validId = assertDirUuid(id, 'id');
    assertValidDirDate(dto.dob, 'dob');
    assertValidDirDate(dto.expiryDate, 'expiryDate');
    const scopedActor: ManagerDirectoryActorContext = { ...actor, actorBranchId: resolveScopedDirBranch(undefined, actor) };
    const ds = assertDirDb(this.dataSource);
    return runDirOp(async () => ({
      success: true, message: MANAGER_MEMBERS_DIRECTORY_MESSAGES.PROFILE_UPDATED,
      data: await ds.transaction((em) => this.repository.updateMemberProfile(em, validLibraryId, validId, dto, scopedActor)),
      requestId: resolveDirRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async graduateMember(libraryId: string | undefined, id: string, dto: GraduateManagerMemberDto, actor: ManagerDirectoryActorContext = {}): Promise<ApiSuccess<ManagerMembersDirectoryDomain>> {
    const validLibraryId = assertDirUuid(libraryId, 'libraryId');
    const validId = assertDirUuid(id, 'id');
    const leftDate = assertValidDirDate(dto.leftDate, 'leftDate');
    if (!leftDate) throw new ManagerMembersDirectoryValidationException('Valid leftDate is required');
    const duration = sanitizeDirText(dto.duration, MANAGER_MEMBERS_DIRECTORY_LIMITS.DURATION_MAX);
    const exam = sanitizeDirText(dto.exam, MANAGER_MEMBERS_DIRECTORY_LIMITS.EXAM_MAX);
    if (!duration || !exam) throw new ManagerMembersDirectoryValidationException('Valid duration and exam are required');
    const sk = dto.currentStatus.trim().toUpperCase().replaceAll(/\s+/g, '_');
    const alumniStatus = sk === 'CLEARED_EXAM' || sk === 'EMPLOYED' || sk === 'HIGHER_STUDIES' ? sk : 'OTHER';
    const dk = (dto.depositSettlementStatus ?? '').trim().toUpperCase().replaceAll(/\s+/g, '_');
    const depositStatus = dk === 'REFUNDED' || dk === 'SETTLED' || dk === 'HELD' ? dk : 'NONE';
    const scopedActor: ManagerDirectoryActorContext = { ...actor, actorBranchId: resolveScopedDirBranch(undefined, actor) };
    const ds = assertDirDb(this.dataSource);
    return runDirOp(async () => ({
      success: true, message: MANAGER_MEMBERS_DIRECTORY_MESSAGES.GRADUATED,
      data: await ds.transaction((em) => this.repository.graduateMember(em, validLibraryId, validId, {
        leftDate, duration, exam, alumniStatus, depositStatus, releaseSeat: dto.releaseSeat !== false,
        designation: sanitizeDirText(dto.designation, MANAGER_MEMBERS_DIRECTORY_LIMITS.DESIGNATION_MAX) ?? null,
        testimonial: sanitizeDirText(dto.testimonial, MANAGER_MEMBERS_DIRECTORY_LIMITS.TESTIMONIAL_MAX) ?? null,
        depositAmountMinor: dto.depositAmountMinor ?? 0,
      }, scopedActor)),
      requestId: resolveDirRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }
}
