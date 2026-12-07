// RESPONSIBILITY: Service orchestrating manager seat allocation history reads.
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import type { ManagerSeatsHistoryRowDomain } from '../history-domain/manager-seats-history.domain.ts';
import type { ManagerSeatsHistoryQueryDto } from '../history-dto/manager-seats-history.dto.ts';
import {
  ManagerSeatsHistoryDatabaseUnavailableException,
  ManagerSeatsHistoryTransactionFailedException,
  ManagerSeatsHistoryValidationException,
} from '../history-exceptions/manager-seats-history.exceptions.ts';
import { ManagerSeatsHistoryRepository } from '../history-repositories/manager-seats-history.repository.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ManagerSeatsHistoryService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerSeatsHistoryRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerSeatsHistoryValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerSeatsHistoryDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listHistory(
    gymId: string | undefined,
    query: ManagerSeatsHistoryQueryDto,
  ): Promise<ApiSuccess<ManagerSeatsHistoryRowDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listHistory(ds.manager, validGymId, query);
      return {
        success: true,
        message: 'MANAGER.SEATS_HISTORY_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSeatsHistoryTransactionFailedException();
    }
  }
}
