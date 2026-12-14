// RESPONSIBILITY: Service orchestrating manager security deposits reads, CSV export, deduction, and refund.
// FLOW: ManagerFinanceSecurityDepositsCommandController | ManagerFinanceSecurityDepositsQueryController -> ManagerFinanceSecurityDepositsService -> DataSource | ManagerFinanceSecurityDepositsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerFinanceSecurityDepositsDatabaseUnavailableException,
  ManagerFinanceSecurityDepositsTransactionFailedException,
  ManagerFinanceSecurityDepositsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-exceptions/manager-finance-security-deposits.exceptions.js';
import { ManagerFinanceSecurityDepositsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceSecurityDepositDomain } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-domain/manager-finance-security-deposits.domain.js';
import type {
  DeductManagerSecurityDepositDto,
  ManagerSecurityDepositsQueryDto,
  RefundManagerSecurityDepositDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-dto/manager-finance-security-deposits.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-finance-security-deposits.service implementation.
 */
@Injectable()
export class ManagerFinanceSecurityDepositsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerFinanceSecurityDepositsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerFinanceSecurityDepositsValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerFinanceSecurityDepositsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listDeposits(
    libraryId: string | undefined,
    query: ManagerSecurityDepositsQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listDeposits(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.SECURITY_DEPOSITS_LISTED',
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
      throw new ManagerFinanceSecurityDepositsTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerSecurityDepositsQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listDepositsForExport(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Smart ID', 'Name', 'Deposit', 'Deduction', 'Refundable', 'Seat', 'Status'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.smartId),
          escape(r.studentName),
          String(r.depositAmountMinor),
          String(r.deductionAmountMinor),
          String(r.refundableMinor),
          escape(r.seatCode ?? ''),
          escape(r.status),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.SECURITY_DEPOSITS_EXPORTED',
        data: {
          filename: `manager-security-deposits-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceSecurityDepositsTransactionFailedException();
    }
  }

  async deductDeposit(
    libraryId: string | undefined,
    id: string,
    dto: DeductManagerSecurityDepositDto,
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.deductDeposit(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.SECURITY_DEPOSIT_DEDUCTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceSecurityDepositsTransactionFailedException();
    }
  }

  async refundDeposit(
    libraryId: string | undefined,
    id: string,
    dto: RefundManagerSecurityDepositDto,
  ): Promise<ApiSuccess<ManagerFinanceSecurityDepositDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.refundDeposit(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.SECURITY_DEPOSIT_REFUNDED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceSecurityDepositsTransactionFailedException();
    }
  }
}
