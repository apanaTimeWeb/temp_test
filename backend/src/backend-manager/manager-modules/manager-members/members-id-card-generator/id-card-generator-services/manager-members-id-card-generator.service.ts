// RESPONSIBILITY: Service orchestrating member ID card generation and print tracking.
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import type { ManagerMemberIdCardDomain } from '../id-card-generator-domain/manager-members-id-card-generator.domain.ts';
import type {
  GenerateManagerIdCardDto,
  ManagerIdCardListQueryDto,
} from '../id-card-generator-dto/manager-members-id-card-generator.dto.ts';
import {
  ManagerMembersIdCardDatabaseUnavailableException,
  ManagerMembersIdCardTransactionFailedException,
  ManagerMembersIdCardValidationException,
} from '../id-card-generator-exceptions/manager-members-id-card-generator.exceptions.ts';
import { ManagerMembersIdCardGeneratorRepository } from '../id-card-generator-repositories/manager-members-id-card-generator.repository.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    gymId: string | undefined,
    query: ManagerIdCardListQueryDto,
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listIdCards(ds.manager, validGymId, query);
      return {
        success: true,
        message: 'MANAGER.ID_CARDS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerMembersIdCardTransactionFailedException();
    }
  }

  async generateCard(
    gymId: string | undefined,
    dto: GenerateManagerIdCardDto,
  ): Promise<ApiSuccess<ManagerMemberIdCardDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.generateCard(em, validGymId, dto));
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

  async recordPrint(gymId: string | undefined, cardId: string): Promise<ApiSuccess<ManagerMemberIdCardDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const validCardId = this.assertUuid(cardId, 'cardId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.recordPrint(em, validGymId, validCardId));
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
}
