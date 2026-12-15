// RESPONSIBILITY: Service orchestrating member ID card generation and print tracking.
// FLOW: ManagerMembersIdCardGeneratorCommandController | ManagerMembersIdCardGeneratorQueryController -> ManagerMembersIdCardGeneratorService -> DataSource | ManagerMembersIdCardGeneratorRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerMembersIdCardDatabaseUnavailableException,
  ManagerMembersIdCardTransactionFailedException,
  ManagerMembersIdCardValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-exceptions/manager-members-id-card-generator.exceptions.js';
import { ManagerMembersIdCardGeneratorRepository } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMemberIdCardDomain } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-domain/manager-members-id-card-generator.domain.js';
import type {
  GenerateManagerIdCardDto,
  ManagerIdCardListQueryDto,
} from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-dto/manager-members-id-card-generator.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-members-id-card-generator.service implementation.
 */
@Injectable()
export class ManagerMembersIdCardGeneratorService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerMembersIdCardGeneratorRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerMembersIdCardValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerMembersIdCardDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listIdCards(
    libraryId: string | undefined,
    query: ManagerIdCardListQueryDto,
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listIdCards(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.ID_CARDS_LISTED',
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
      throw new ManagerMembersIdCardTransactionFailedException();
    }
  }

  async generateCard(
    libraryId: string | undefined,
    dto: GenerateManagerIdCardDto,
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.generateCard(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.ID_CARD_GENERATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersIdCardTransactionFailedException();
    }
  }

  /**
   * @description Executes recordPrint operation.
   * @returns Promise resolving to the operation result.
   */
  async recordPrint(libraryId: string | undefined, cardId: string): Promise<ApiSuccess<ManagerMemberIdCardDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validCardId = this.assertUuid(cardId, 'cardId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.recordPrint(em, validLibraryId, validCardId));
      return {
        success: true,
        message: 'MANAGER.ID_CARD_PRINTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersIdCardTransactionFailedException();
    }
  }

  async listCandidates(libraryId?: string, branchId?: string) {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const data = await this.repository.listCandidates(ds.manager, validLibraryId, validBranchId);
      return { success: true as const, message: 'MANAGER.ID_CARD_CANDIDATES_LISTED', data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersIdCardTransactionFailedException();
    }
  }

  async getCandidateById(libraryId: string | undefined, id: string) {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();
    try {
      const data = await this.repository.getCandidateById(ds.manager, validLibraryId, validId);
      return { success: true as const, message: 'MANAGER.ID_CARD_CANDIDATE_LOADED', data, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersIdCardTransactionFailedException();
    }
  }
}
