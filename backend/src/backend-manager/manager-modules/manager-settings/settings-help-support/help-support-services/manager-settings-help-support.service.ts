// RESPONSIBILITY: Service orchestrating manager support tickets, announcements, and system status.
// FLOW: ManagerSettingsHelpSupportCommandController | ManagerSettingsHelpSupportQueryController -> ManagerSettingsHelpSupportService -> DataSource | ManagerSettingsHelpSupportRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerSettingsHelpSupportDatabaseUnavailableException,
  ManagerSettingsHelpSupportTransactionFailedException,
  ManagerSettingsHelpSupportValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';
import { ManagerSettingsHelpSupportRepository } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerSupportAnnouncementDomain,
  ManagerSupportTicketDomain,
  ManagerSystemStatusDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';
import type {
  CreateManagerSupportTicketDto,
  ManagerHelpSupportQueryDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-settings-help-support.service implementation.
 */
@Injectable()
export class ManagerSettingsHelpSupportService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerSettingsHelpSupportRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerSettingsHelpSupportValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerSettingsHelpSupportDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listTickets(
    libraryId: string | undefined,
    query: ManagerHelpSupportQueryDto,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const result = await this.repository.listTickets(ds.manager, validLibraryId, query);
      const totalPages = Math.max(1, Math.ceil(result.total / result.limit));
      return {
        success: true,
        message: 'MANAGER.SUPPORT_TICKETS_LISTED',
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
      throw new ManagerSettingsHelpSupportTransactionFailedException();
    }
  }

  async getTicketById(
    libraryId: string | undefined,
    id: string,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await this.repository.getTicketById(ds.manager, validLibraryId, validId);
      return {
        success: true,
        message: 'MANAGER.SUPPORT_TICKET_LOADED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSettingsHelpSupportTransactionFailedException();
    }
  }

  async createTicket(
    libraryId: string | undefined,
    dto: CreateManagerSupportTicketDto,
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.createTicket(em, validLibraryId, dto));
      return {
        success: true,
        message: 'MANAGER.SUPPORT_TICKET_CREATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerSettingsHelpSupportTransactionFailedException();
    }
  }

  async listAnnouncements(
    libraryId: string | undefined,
    query: ManagerHelpSupportQueryDto,
  ): Promise<ApiSuccess<ManagerSupportAnnouncementDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = query.branchId?.trim() ? this.assertUuid(query.branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const result = await this.repository.listAnnouncements(ds.manager, validLibraryId, {
        ...query,
        branchId: validBranchId,
      });
      const totalPages = Math.max(1, Math.ceil(result.total / result.limit));
      return {
        success: true,
        message: 'MANAGER.ANNOUNCEMENTS_LISTED',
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
      throw new ManagerSettingsHelpSupportTransactionFailedException();
    }
  }

  /**
   * @description Executes getSystemStatus operation.
   * @returns Promise resolving to the operation result.
   */
  async getSystemStatus(libraryId?: string): Promise<ApiSuccess<ManagerSystemStatusDomain>> {
    this.assertUuid(libraryId, 'libraryId');
    const dbConnected = Boolean(this.dataSource?.isInitialized);

    return {
      success: true,
      message: 'MANAGER.SYSTEM_STATUS_LOADED',
      data: {
        databaseConnected: dbConnected,
        serverTimeUtc: new Date().toISOString(),
        services: [
          { name: 'PostgreSQL Tenant Store', status: dbConnected ? 'OPERATIONAL' : 'DEGRADED' },
          { name: 'Attendance & QR Engine', status: dbConnected ? 'OPERATIONAL' : 'DEGRADED' },
          { name: 'Fee & Settlement Ledger', status: dbConnected ? 'OPERATIONAL' : 'DEGRADED' },
        ],
      },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }
}
