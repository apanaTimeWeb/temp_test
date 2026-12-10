// RESPONSIBILITY: Service orchestrating manager WhatsApp delivery logs, CSV export, and resend.
// FLOW: ManagerCommunicationWhatsappLogsCommandController | ManagerCommunicationWhatsappLogsQueryController -> ManagerCommunicationWhatsappLogsService -> DataSource | ManagerCommunicationWhatsappLogsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerCommunicationWhatsappLogsDatabaseUnavailableException,
  ManagerCommunicationWhatsappLogsTransactionFailedException,
  ManagerCommunicationWhatsappLogsValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/manager-communication-whatsapp-logs.exceptions.js';
import { ManagerCommunicationWhatsappLogsRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerWhatsappLogDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.js';
import type { ManagerWhatsappLogsQueryDto } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-dto/manager-communication-whatsapp-logs.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-communication-whatsapp-logs.service implementation.
 */
@Injectable()
export class ManagerCommunicationWhatsappLogsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerCommunicationWhatsappLogsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerCommunicationWhatsappLogsValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerCommunicationWhatsappLogsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listLogs(
    libraryId: string | undefined,
    query: ManagerWhatsappLogsQueryDto,
  ): Promise<ApiSuccess<ManagerWhatsappLogDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listLogs(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.WHATSAPP_LOGS_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationWhatsappLogsTransactionFailedException();
    }
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerWhatsappLogsQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const rows = await this.repository.listLogs(ds.manager, validLibraryId, query);
      const escape = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
      const header = ['Recipient', 'Phone', 'Type', 'Mode', 'Status', 'Created At'].join(',');
      const lines = rows.map((r) =>
        [
          escape(r.studentName ?? ''),
          escape(r.recipientPhone),
          escape(r.messageType),
          escape(r.dispatchMode),
          escape(r.status),
          escape(r.createdAt),
        ].join(','),
      );
      return {
        success: true,
        message: 'MANAGER.WHATSAPP_LOGS_EXPORTED',
        data: {
          filename: `manager-whatsapp-logs-${new Date().toISOString().slice(0, 10)}.csv`,
          csv: [header, ...lines].join('\n'),
          count: rows.length,
        },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationWhatsappLogsTransactionFailedException();
    }
  }

  /**
   * @description Executes resendMessage operation.
   * @returns Promise resolving to the operation result.
   */
  async resendMessage(libraryId: string | undefined, id: string): Promise<ApiSuccess<ManagerWhatsappLogDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.resendMessage(em, validLibraryId, validId));
      return {
        success: true,
        message: 'MANAGER.WHATSAPP_MESSAGE_QUEUED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationWhatsappLogsTransactionFailedException();
    }
  }
}
