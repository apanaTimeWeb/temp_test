// RESPONSIBILITY: Service orchestrating manager membership renewals, CSV export, and reminders.
// FLOW: ManagerFinanceRenewalsCommandController | ManagerFinanceRenewalsQueryController -> ManagerFinanceRenewalsService -> DataSource | ManagerFinanceRenewalsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerFinanceRenewalsDatabaseUnavailableException,
  ManagerFinanceRenewalsTransactionFailedException,
  ManagerFinanceRenewalsValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-exceptions/manager-finance-renewals.exceptions.js';
import { ManagerFinanceRenewalsRepository } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerFinanceRenewalReleaseSeatResultDomain,
  ManagerFinanceRenewalResultDomain,
  ManagerFinanceRenewalRowDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import type {
  ManagerFinanceRenewalsListQueryDto,
  RenewManagerMemberDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-dto/manager-finance-renewals.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-finance-renewals.service implementation.
 */
@Injectable()
export class ManagerFinanceRenewalsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerFinanceRenewalsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerFinanceRenewalsValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerFinanceRenewalsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listRenewals(
    libraryId: string | undefined,
    query: ManagerFinanceRenewalsListQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceRenewalRowDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const { items, total, page, limit } = await this.repository.listRenewals(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      return {
        success: true,
        message: 'MANAGER.RENEWALS_LISTED',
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
      throw new ManagerFinanceRenewalsTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerFinanceRenewalsListQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listRenewalsForExport(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Smart ID', 'Name', 'Phone', 'Plan', 'Shift', 'Seat', 'Expiry Date', 'Days Left', 'Status'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.smartId),
          escape(r.name),
          escape(r.phone),
          escape(r.planName),
          escape(r.shiftName),
          escape(r.seatCode),
          escape(r.expiryDate),
          String(r.daysLeft),
          escape(r.status),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.RENEWALS_EXPORTED',
        data: {
          filename: `manager-renewals-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceRenewalsTransactionFailedException();
    }
  }

  async renewMember(
    libraryId: string | undefined,
    id: string,
    dto: RenewManagerMemberDto,
  ): Promise<ApiSuccess<ManagerFinanceRenewalResultDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.renewMember(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.MEMBER_RENEWED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceRenewalsTransactionFailedException();
    }
  }

  async sendReminder(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<{ memberId: string; sent: boolean }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.sendReminder(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.RENEWAL_REMINDER_SENT',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceRenewalsTransactionFailedException();
    }
  }

  async releaseSeat(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<ManagerFinanceRenewalReleaseSeatResultDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.releaseSeat(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.RENEWAL_SEAT_RELEASED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceRenewalsTransactionFailedException();
    }
  }

  async autoReleaseSeats(
    libraryId: string | undefined,
  ): Promise<ApiSuccess<ManagerFinanceRenewalReleaseSeatResultDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.autoReleaseSeats(em, validLibraryId));
      return {
        success: true,
        message: 'MANAGER.RENEWAL_SEATS_AUTO_RELEASED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceRenewalsTransactionFailedException();
    }
  }
}
