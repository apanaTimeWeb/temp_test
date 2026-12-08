// RESPONSIBILITY: Service orchestrating manager daily cash settlements, KPIs, and CSV export.
import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import type {
  ManagerDailySettlementDomain,
  ManagerDailySettlementKpisDomain,
} from '../daily-settlement-domain/manager-accounting-daily-settlement.domain.ts';
import type {
  ManagerDailySettlementQueryDto,
  SettleManagerShiftDto,
} from '../daily-settlement-dto/manager-accounting-daily-settlement.dto.ts';
import {
  ManagerAccountingDailySettlementDatabaseUnavailableException,
  ManagerAccountingDailySettlementTransactionFailedException,
  ManagerAccountingDailySettlementValidationException,
} from '../daily-settlement-exceptions/manager-accounting-daily-settlement.exceptions.ts';
import { ManagerAccountingDailySettlementRepository } from '../daily-settlement-repositories/manager-accounting-daily-settlement.repository.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    gymId: string | undefined,
    query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain[]>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listSettlements(ds.manager, validGymId, query);
      return {
        success: true,
        message: 'MANAGER.DAILY_SETTLEMENTS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerAccountingDailySettlementTransactionFailedException();
    }
  }

  async getKpis(
    gymId: string | undefined,
    query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementKpisDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getKpis(ds.manager, validGymId, query);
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
    gymId: string | undefined,
    query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listSettlements(ds.manager, validGymId, query);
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
    gymId: string | undefined,
    shift: string,
    dto: SettleManagerShiftDto,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain>> {
    const validGymId = this.assertUuid(gymId, 'gymId');
    if (!shift?.trim()) {
      throw new ManagerAccountingDailySettlementValidationException('shift is required');
    }
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.settleShift(em, validGymId, shift, dto));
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
