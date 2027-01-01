// RESPONSIBILITY: Service orchestrating member ID cards with branch scope, tenant date, and pagination.
// FLOW: controllers -> ManagerMembersIdCardGeneratorService -> guard helper -> repository

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_ID_CARD_LIMITS,
  MANAGER_ID_CARD_MESSAGES,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-constants/manager-members-id-card-generator.constants.js';
import { ManagerMembersIdCardNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-exceptions/manager-members-id-card-generator.exceptions.js';
import { ManagerMembersIdCardGeneratorRepository } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator.repository.js';
import {
  assertCardDb,
  assertCardUuid,
  resolveCardRequestId,
  resolveScopedCardBranch,
  runCardOp,
  sanitizeCardText,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-services/manager-members-id-card-generator-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMemberIdCardDomain } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-domain/manager-members-id-card-generator.domain.js';
import type {
  GenerateManagerIdCardDto,
  ManagerIdCardListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-dto/manager-members-id-card-generator.dto.js';
import type {
  ManagerIdCardActorContext,
  ManagerIdCardCandidateDto,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-types/manager-members-id-card-generator.types.js';

/** manager-members-id-card-generator.service implementation. */
@Injectable()
export class ManagerMembersIdCardGeneratorService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersIdCardGeneratorRepository,
  ) {}

  async listBranchShifts(libraryId: string | undefined, branchId?: string, actor: ManagerIdCardActorContext = {}): Promise<ApiSuccess<Array<{ id: string; name: string; startTime: string; endTime: string }>>> {
    const validLibraryId = assertCardUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedCardBranch(branchId, actor);
    const ds = assertCardDb(this.dataSource);
    return runCardOp(async () => ({
      success: true, message: MANAGER_ID_CARD_MESSAGES.LISTED,
      data: await this.repository.listBranchShifts(ds.manager, validLibraryId, scopedBranchId),
      requestId: resolveCardRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async listIdCards(
    libraryId: string | undefined,
    query: ManagerIdCardListQueryDto,
    actor: ManagerIdCardActorContext = {},
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain[]>> {
    const validLibraryId = assertCardUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedCardBranch(query.branchId, actor);
    const memberId = query.memberId?.trim() ? assertCardUuid(query.memberId, 'memberId') : undefined;
    const ds = assertCardDb(this.dataSource);
    return runCardOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerMembersIdCardNotFoundException('Branch not found');
      }
      const { items, total, page, limit } = await this.repository.listIdCards(ds.manager, validLibraryId, {
        branchId: scopedBranchId, memberId, page: query.page, limit: query.limit,
      });
      return {
        success: true, message: MANAGER_ID_CARD_MESSAGES.LISTED, data: items,
        meta: buildPaginationMeta(total, page, limit), requestId: resolveCardRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async generateCard(
    libraryId: string | undefined,
    dto: GenerateManagerIdCardDto,
    actor: ManagerIdCardActorContext = {},
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain>> {
    const validLibraryId = assertCardUuid(libraryId, 'libraryId');
    const memberId = assertCardUuid(dto.memberId, 'memberId');
    const templateCode = sanitizeCardText(dto.templateCode, MANAGER_ID_CARD_LIMITS.TEMPLATE_CODE_MAX) ?? MANAGER_ID_CARD_LIMITS.DEFAULT_TEMPLATE;
    const scopedActor: ManagerIdCardActorContext = { ...actor, actorBranchId: resolveScopedCardBranch(undefined, actor) };
    const ds = assertCardDb(this.dataSource);
    return runCardOp(async () => {
      const data = await ds.transaction(async (em) => {
        const businessDate = await this.repository.resolveTenantBusinessDate(em, validLibraryId);
        return this.repository.generateCard(em, validLibraryId, { memberId, templateCode, businessDate }, scopedActor);
      });
      return {
        success: true, message: MANAGER_ID_CARD_MESSAGES.GENERATED,
        data, requestId: resolveCardRequestId(actor), statusCode: HttpStatus.CREATED,
      };
    });
  }

  async recordPrint(
    libraryId: string | undefined,
    cardId: string,
    actor: ManagerIdCardActorContext = {},
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain>> {
    const validLibraryId = assertCardUuid(libraryId, 'libraryId');
    const validCardId = assertCardUuid(cardId, 'cardId');
    const scopedActor: ManagerIdCardActorContext = { ...actor, actorBranchId: resolveScopedCardBranch(undefined, actor) };
    const ds = assertCardDb(this.dataSource);
    return runCardOp(async () => ({
      success: true, message: MANAGER_ID_CARD_MESSAGES.PRINTED,
      data: await ds.transaction((em) => this.repository.recordPrint(em, validLibraryId, validCardId, scopedActor)),
      requestId: resolveCardRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async listCandidates(
    libraryId?: string,
    branchId?: string,
    actor: ManagerIdCardActorContext = {},
    opts?: { page?: number; limit?: number },
  ): Promise<ApiSuccess<ManagerIdCardCandidateDto[]>> {
    const validLibraryId = assertCardUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedCardBranch(branchId, actor);
    const ds = assertCardDb(this.dataSource);
    return runCardOp(async () => {
      if (scopedBranchId && !(await this.repository.branchBelongsToLibrary(ds.manager, validLibraryId, scopedBranchId))) {
        throw new ManagerMembersIdCardNotFoundException('Branch not found');
      }
      const { items, total, page, limit } = await this.repository.listCandidates(ds.manager, validLibraryId, scopedBranchId, opts);
      return {
        success: true, message: MANAGER_ID_CARD_MESSAGES.CANDIDATES_LISTED,
        data: items,
        meta: buildPaginationMeta(total, page, limit),
        requestId: resolveCardRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async getCandidateById(
    libraryId: string | undefined,
    id: string,
    actor: ManagerIdCardActorContext = {},
  ): Promise<ApiSuccess<ManagerIdCardCandidateDto>> {
    const validLibraryId = assertCardUuid(libraryId, 'libraryId');
    const validId = assertCardUuid(id, 'id');
    const scopedActor: ManagerIdCardActorContext = { ...actor, actorBranchId: resolveScopedCardBranch(undefined, actor) };
    const ds = assertCardDb(this.dataSource);
    return runCardOp(async () => ({
      success: true, message: MANAGER_ID_CARD_MESSAGES.CANDIDATE_LOADED,
      data: await this.repository.getCandidateById(ds.manager, validLibraryId, validId, scopedActor),
      requestId: resolveCardRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }
}
