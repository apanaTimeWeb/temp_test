// RESPONSIBILITY: Service orchestrating manager payment promises CRUD, CSV export, and fulfillment.
// FLOW: ManagerFinancePaymentPromisesCommandController | ManagerFinancePaymentPromisesQueryController -> ManagerFinancePaymentPromisesService -> DataSource | ManagerFinancePaymentPromisesRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerFinancePaymentPromisesDatabaseUnavailableException,
  ManagerFinancePaymentPromisesTransactionFailedException,
  ManagerFinancePaymentPromisesValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-exceptions/manager-finance-payment-promises.exceptions.js';
import { ManagerFinancePaymentPromisesRepository } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerFinancePaymentPromiseCandidateDomain,
  ManagerFinancePaymentPromiseDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-domain/manager-finance-payment-promises.domain.js';
import type {
  CreateManagerPaymentPromiseDto,
  ManagerPaymentPromisesQueryDto,
  UpdateManagerPaymentPromiseDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-dto/manager-finance-payment-promises.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-finance-payment-promises.service implementation.
 */
@Injectable()
export class ManagerFinancePaymentPromisesService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerFinancePaymentPromisesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerFinancePaymentPromisesValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerFinancePaymentPromisesDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listPromises(
    libraryId: string | undefined,
    query: ManagerPaymentPromisesQueryDto,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listPromises(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.PAYMENT_PROMISES_LISTED',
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
      throw new ManagerFinancePaymentPromisesTransactionFailedException();
    }
  }

  async listMemberCandidates(
    libraryId: string | undefined,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseCandidateDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listMemberCandidates(ds.manager, validLibraryId);
      return {
        success: true,
        message: 'MANAGER.PAYMENT_PROMISE_MEMBERS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinancePaymentPromisesTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerPaymentPromisesQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listPromisesForExport(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Smart ID', 'Name', 'Phone', 'Promised Amount', 'Expected Date', 'Times Changed', 'Status'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.smartId),
          escape(r.studentName),
          escape(r.phone),
          String(r.promisedAmountMinor),
          escape(r.expectedDate),
          String(r.timesChanged),
          escape(r.status),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.PAYMENT_PROMISES_EXPORTED',
        data: {
          filename: `manager-payment-promises-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinancePaymentPromisesTransactionFailedException();
    }
  }

  async createPromise(
    libraryId: string | undefined,
    dto: CreateManagerPaymentPromiseDto,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.createPromise(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.PAYMENT_PROMISE_CREATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinancePaymentPromisesTransactionFailedException();
    }
  }

  async updatePromise(
    libraryId: string | undefined,
    id: string,
    dto: UpdateManagerPaymentPromiseDto,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.updatePromise(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.PAYMENT_PROMISE_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinancePaymentPromisesTransactionFailedException();
    }
  }

  async markPaid(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<ManagerFinancePaymentPromiseDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.markPaid(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.PAYMENT_PROMISE_FULFILLED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinancePaymentPromisesTransactionFailedException();
    }
  }
}
