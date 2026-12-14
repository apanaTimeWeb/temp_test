// RESPONSIBILITY: Service orchestrating manager daily cash settlements, KPIs, and CSV export.
// FLOW: ManagerAccountingDailySettlementCommandController | ManagerAccountingDailySettlementQueryController -> ManagerAccountingDailySettlementService -> DataSource | ManagerAccountingDailySettlementRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerAccountingDailySettlementDatabaseUnavailableException,
  ManagerAccountingDailySettlementTransactionFailedException,
  ManagerAccountingDailySettlementValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-exceptions/manager-accounting-daily-settlement.exceptions.js';
import { ManagerAccountingDailySettlementRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerDailySettlementDomain,
  ManagerDailySettlementKpisDomain,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type {
  ManagerDailySettlementQueryDto,
  SettleManagerShiftDto,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-dto/manager-accounting-daily-settlement.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-accounting-daily-settlement.service implementation.
 */
@Injectable()
export class ManagerAccountingDailySettlementService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerAccountingDailySettlementRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerAccountingDailySettlementValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerAccountingDailySettlementDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listSettlements(
    libraryId: string | undefined,
    query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = query.branchId?.trim() ? this.assertUuid(query.branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const result = await this.repository.listSettlements(ds.manager, validLibraryId, {
        ...query,
        branchId: validBranchId,
      });
      const totalPages = Math.max(1, Math.ceil(result.total / result.limit));
      return {
        success: true,
        message: 'MANAGER.DAILY_SETTLEMENTS_LISTED',
        data: result.items,
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages,
          hasNextPage: result.page < totalPages,
          hasPrevPage: result.page > 1,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingDailySettlementTransactionFailedException();
    }
  }

  async getKpis(
    libraryId: string | undefined,
    query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementKpisDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getKpis(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.DAILY_SETTLEMENT_KPIS_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingDailySettlementTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = query.branchId?.trim() ? this.assertUuid(query.branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const result = await this.repository.listSettlements(ds.manager, validLibraryId, {
        ...query,
        branchId: validBranchId,
      });
      const rows = result.items;
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Date', 'Shift', 'Manager', 'Cash Collected', 'UPI Collected', 'Expenses', 'Expected', 'Handover', 'Difference', 'Status'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.settlementDate),
          escape(r.shiftName),
          escape(r.managerName),
          String(r.cashCollectedMinor),
          String(r.upiCollectedMinor),
          String(r.expensesPaidMinor),
          String(r.expectedClosingCashMinor),
          String(r.actualHandoverCashMinor),
          String(r.differenceMinor),
          escape(r.status),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.DAILY_SETTLEMENTS_EXPORTED',
        data: {
          filename: `manager-daily-settlements-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingDailySettlementTransactionFailedException();
    }
  }

  async settleShift(
    libraryId: string | undefined,
    shift: string,
    dto: SettleManagerShiftDto,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const trimmedShift = shift?.trim();
    if (!trimmedShift || trimmedShift.length > 64) {
      throw new ManagerAccountingDailySettlementValidationException('Valid shift name (1-64 chars) is required');
    }
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.settleShift(em, validLibraryId, trimmedShift, dto));
      return {
        success: true,
        message: 'MANAGER.SHIFT_SETTLED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingDailySettlementTransactionFailedException();
    }
  }
}
