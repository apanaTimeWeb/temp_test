// RESPONSIBILITY: Service orchestrating manager member trust score reads and CSV export.
// FLOW: ManagerFinanceTrustScoresQueryController -> ManagerFinanceTrustScoresService -> DataSource | ManagerFinanceTrustScoresRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerFinanceTrustScoresDatabaseUnavailableException,
  ManagerFinanceTrustScoresTransactionFailedException,
  ManagerFinanceTrustScoresValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-exceptions/manager-finance-trust-scores.exceptions.js';
import { ManagerFinanceTrustScoresRepository } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-repositories/manager-finance-trust-scores.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceTrustScoreDomain } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-domain/manager-finance-trust-scores.domain.js';
import type { ManagerTrustScoresQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-dto/manager-finance-trust-scores.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-finance-trust-scores.service implementation.
 */
@Injectable()
export class ManagerFinanceTrustScoresService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerFinanceTrustScoresRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerFinanceTrustScoresValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerFinanceTrustScoresDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listTrustScores(
    libraryId: string | undefined,
    query: ManagerTrustScoresQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceTrustScoreDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listTrustScores(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.TRUST_SCORES_LISTED',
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
      throw new ManagerFinanceTrustScoresTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerTrustScoresQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listTrustScoresForExport(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Smart ID', 'Name', 'Phone', 'Shift', 'Trust Score', 'Total Promises', 'Times Changed', 'Fulfilled', 'Badge'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.smartId),
          escape(r.studentName),
          escape(r.phone ?? ''),
          escape(r.shift ?? 'Full Day'),
          String(r.trustScore),
          String(r.totalPromises),
          String(r.timesChanged),
          String(r.fulfilledCount),
          escape(r.badge),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.TRUST_SCORES_EXPORTED',
        data: {
          filename: `manager-trust-scores-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceTrustScoresTransactionFailedException();
    }
  }

  async getBySmartId(
    libraryId: string | undefined,
    smartId: string,
  ): Promise<ApiSuccess<ManagerFinanceTrustScoreDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const trimmedSmartId = smartId?.trim();
    if (!trimmedSmartId || trimmedSmartId.length > 64) {
      throw new ManagerFinanceTrustScoresValidationException('Valid smartId (1-64 chars) is required');
    }
    const ds = this.assertDb();

    try {
      const data = await this.repository.getBySmartIdOrMemberId(ds.manager, validLibraryId, smartId);
      return {
        success: true,
        message: 'MANAGER.TRUST_SCORE_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceTrustScoresTransactionFailedException();
    }
  }
}
