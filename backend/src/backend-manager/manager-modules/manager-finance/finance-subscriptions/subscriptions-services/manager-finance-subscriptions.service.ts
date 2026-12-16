// RESPONSIBILITY: Service orchestrating manager member subscriptions reads, CSV export, and cancellation.
// FLOW: ManagerFinanceSubscriptionsCommandController | ManagerFinanceSubscriptionsQueryController -> ManagerFinanceSubscriptionsService -> DataSource | ManagerFinanceSubscriptionsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerFinanceSubscriptionsDatabaseUnavailableException,
  ManagerFinanceSubscriptionsTransactionFailedException,
  ManagerFinanceSubscriptionsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-exceptions/manager-finance-subscriptions.exceptions.js';
import { ManagerFinanceSubscriptionsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceSubscriptionDomain } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-domain/manager-finance-subscriptions.domain.js';
import type {
  ManagerFinanceSubscriptionsQueryDto,
  RenewManagerSubscriptionDto,
  UpgradeManagerSubscriptionDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-dto/manager-finance-subscriptions.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-finance-subscriptions.service implementation.
 */
@Injectable()
export class ManagerFinanceSubscriptionsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerFinanceSubscriptionsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerFinanceSubscriptionsValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerFinanceSubscriptionsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listSubscriptions(
    libraryId: string | undefined,
    query: ManagerFinanceSubscriptionsQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listSubscriptions(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.SUBSCRIPTIONS_LISTED',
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
      throw new ManagerFinanceSubscriptionsTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerFinanceSubscriptionsQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listSubscriptionsForExport(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Smart ID', 'Name', 'Plan', 'Shift', 'Start Date', 'End Date', 'Total', 'Paid', 'Due', 'Status'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.smartId),
          escape(r.studentName),
          escape(r.planName),
          escape(r.shiftName),
          escape(r.startDate),
          escape(r.endDate),
          String(r.totalAmountMinor),
          String(r.paidAmountMinor),
          String(r.dueAmountMinor),
          escape(r.status),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.SUBSCRIPTIONS_EXPORTED',
        data: {
          filename: `manager-subscriptions-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceSubscriptionsTransactionFailedException();
    }
  }

  async getSubscriptionById(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getSubscriptionById(ds.manager, validLibraryId, validId);
      return {
        success: true,
        message: 'MANAGER.SUBSCRIPTION_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceSubscriptionsTransactionFailedException();
    }
  }

  async cancelSubscription(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.cancelSubscription(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.SUBSCRIPTION_CANCELLED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceSubscriptionsTransactionFailedException();
    }
  }

  async renewSubscription(
    libraryId: string | undefined,
    id: string,
    dto: RenewManagerSubscriptionDto,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.renewSubscription(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.SUBSCRIPTION_RENEWED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceSubscriptionsTransactionFailedException();
    }
  }

  async upgradeSubscription(
    libraryId: string | undefined,
    id: string,
    dto: UpgradeManagerSubscriptionDto,
  ): Promise<ApiSuccess<ManagerFinanceSubscriptionDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.upgradeSubscription(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.SUBSCRIPTION_UPGRADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceSubscriptionsTransactionFailedException();
    }
  }
}
