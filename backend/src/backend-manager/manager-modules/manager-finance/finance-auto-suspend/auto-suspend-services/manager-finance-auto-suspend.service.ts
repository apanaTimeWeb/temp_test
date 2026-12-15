// RESPONSIBILITY: Service orchestrating manager auto-suspend queue reads, CSV export, suspend, and reinstate.
// FLOW: ManagerFinanceAutoSuspendCommandController | ManagerFinanceAutoSuspendQueryController -> ManagerFinanceAutoSuspendService -> DataSource | ManagerFinanceAutoSuspendRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerFinanceAutoSuspendDatabaseUnavailableException,
  ManagerFinanceAutoSuspendTransactionFailedException,
  ManagerFinanceAutoSuspendValidationException,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-exceptions/manager-finance-auto-suspend.exceptions.js';
import { ManagerFinanceAutoSuspendRepository } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerFinanceAutoSuspendItemDomain,
  ManagerFinanceAutoSuspendListPayloadDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-domain/manager-finance-auto-suspend.domain.js';
import type { ManagerAutoSuspendQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-dto/manager-finance-auto-suspend.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-finance-auto-suspend.service implementation.
 */
@Injectable()
export class ManagerFinanceAutoSuspendService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerFinanceAutoSuspendRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerFinanceAutoSuspendValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerFinanceAutoSuspendDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listQueue(
    libraryId: string | undefined,
    query: ManagerAutoSuspendQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendListPayloadDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const [items, config] = await Promise.all([
        this.repository.listQueue(ds.manager, validLibraryId, query),
        this.repository.getSummaryConfig(ds.manager, validLibraryId, query.branchId),
      ]);
      return {
        success: true,
        message: 'MANAGER.AUTO_SUSPEND_LISTED',
        data: { items, config },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceAutoSuspendTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerAutoSuspendQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listQueue(ds.manager, validLibraryId, query);
      const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
      const header = ['Smart ID', 'Name', 'Phone', 'Seat', 'Status', 'Due Fee', 'Absent Days', 'Reason'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.smartId),
          escape(r.studentName),
          escape(r.phone),
          escape(r.seatCode ?? ''),
          escape(r.status),
          String(r.dueFeeMinor),
          String(r.consecutiveAbsentDays),
          escape(r.reason),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.AUTO_SUSPEND_EXPORTED',
        data: {
          filename: `manager-auto-suspend-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceAutoSuspendTransactionFailedException();
    }
  }

  async suspendMember(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendItemDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.suspendMember(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.MEMBER_SUSPENDED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceAutoSuspendTransactionFailedException();
    }
  }

  async reinstateMember(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendItemDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.reinstateMember(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.MEMBER_REINSTATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerFinanceAutoSuspendTransactionFailedException();
    }
  }
}
