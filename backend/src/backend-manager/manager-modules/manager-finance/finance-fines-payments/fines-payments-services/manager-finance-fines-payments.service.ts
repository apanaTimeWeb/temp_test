// RESPONSIBILITY: Service orchestrating manager fines listing, CSV export, waive, and collection.
// FLOW: ManagerFinanceFinesPaymentsCommandController | ManagerFinanceFinesPaymentsQueryController -> ManagerFinanceFinesPaymentsService -> DataSource | ManagerFinanceFinesPaymentsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerFinanceFinesPaymentsDatabaseUnavailableException,
  ManagerFinanceFinesPaymentsTransactionFailedException,
  ManagerFinanceFinesPaymentsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-exceptions/manager-finance-fines-payments.exceptions.js';
import { ManagerFinanceFinesPaymentsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceFineDomain } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-domain/manager-finance-fines-payments.domain.js';
import type {
  CollectManagerFineDto,
  ManagerFinesPaymentsQueryDto,
  WaiveManagerFineDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-dto/manager-finance-fines-payments.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-finance-fines-payments.service implementation.
 */
@Injectable()
export class ManagerFinanceFinesPaymentsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerFinanceFinesPaymentsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerFinanceFinesPaymentsValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerFinanceFinesPaymentsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listFines(
    libraryId: string | undefined,
    query: ManagerFinesPaymentsQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listFines(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.FINES_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceFinesPaymentsTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerFinesPaymentsQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listFines(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Smart ID', 'Name', 'Fine Type', 'Amount', 'Waived', 'Days Overdue', 'Due Date', 'Status'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.smartId),
          escape(r.studentName),
          escape(r.fineType),
          String(r.amountMinor),
          String(r.waivedMinor),
          String(r.daysOverdue),
          escape(r.dueDate ?? ''),
          escape(r.status),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.FINES_EXPORTED',
        data: {
          filename: `manager-fines-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceFinesPaymentsTransactionFailedException();
    }
  }

  async waiveFine(
    libraryId: string | undefined,
    id: string,
    dto: WaiveManagerFineDto,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.waiveFine(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.FINE_WAIVED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceFinesPaymentsTransactionFailedException();
    }
  }

  async collectFine(
    libraryId: string | undefined,
    id: string,
    dto: CollectManagerFineDto,
  ): Promise<ApiSuccess<ManagerFinanceFineDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.collectFine(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.FINE_COLLECTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceFinesPaymentsTransactionFailedException();
    }
  }
}
