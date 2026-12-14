// RESPONSIBILITY: Service orchestrating manager seat allocation history reads.
// FLOW: ManagerSeatsHistoryQueryController -> ManagerSeatsHistoryService -> DataSource | ManagerSeatsHistoryRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerSeatsHistoryDatabaseUnavailableException,
  ManagerSeatsHistoryTransactionFailedException,
  ManagerSeatsHistoryValidationException,
} from '@/backend-manager/manager-modules/manager-seats/seats-history/history-exceptions/manager-seats-history.exceptions.js';
import { ManagerSeatsHistoryRepository } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-repositories/manager-seats-history.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSeatsHistoryRowDomain } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-domain/manager-seats-history.domain.js';
import type { ManagerSeatsHistoryQueryDto } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-dto/manager-seats-history.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-seats-history.service implementation.
 */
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
    libraryId: string | undefined,
    query: ManagerSeatsHistoryQueryDto,
  ): Promise<ApiSuccess<ManagerSeatsHistoryRowDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listHistory(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.SEATS_HISTORY_LISTED',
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
      throw new ManagerSeatsHistoryTransactionFailedException();
    }
  }
}
