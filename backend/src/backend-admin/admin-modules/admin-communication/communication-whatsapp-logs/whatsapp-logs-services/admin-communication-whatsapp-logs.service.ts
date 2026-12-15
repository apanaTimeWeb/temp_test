// RESPONSIBILITY: Service orchestrating WhatsApp dispatch logs & status updates.
// FLOW: AdminCommunicationWhatsappLogsCommandController | AdminCommunicationWhatsappLogsQueryController -> AdminCommunicationWhatsappLogsService -> DataSource | AdminCommunicationWhatsappLogsRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  AdminCommunicationWhatsappLogCreateDto,
  AdminCommunicationWhatsappLogStatusDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-dto/admin-communication-whatsapp-logs.dto.js';
import {
  AdminWhatsappLogsDatabaseUnavailableException,
  AdminWhatsappLogsTransactionFailedException,
  AdminWhatsappLogsValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/admin-communication-whatsapp-logs.exceptions.js';
import { AdminCommunicationWhatsappLogsRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-repositories/admin-communication-whatsapp-logs.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationWhatsappLogDomain } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-communication-whatsapp-logs.service implementation.
 */
@Injectable()
export class AdminCommunicationWhatsappLogsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminCommunicationWhatsappLogsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminWhatsappLogsValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminWhatsappLogsDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listLogs(
    libraryId?: string,
    branchId?: string,
    status?: string,
    messageType?: string,
    page?: number,
    limit?: number,
    search?: string,
    dispatchMode?: string,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappLogDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listLogs(
        ds.manager,
        validLibraryId,
        validBranchId,
        status?.trim() || undefined,
        messageType?.trim() || undefined,
        safePage,
        safeLimit,
        search?.trim() || undefined,
        dispatchMode?.trim() || undefined,
        dateFrom?.slice(0, 10) || undefined,
        dateTo?.slice(0, 10) || undefined,
      );
      return {
        success: true,
        message: 'ADMIN.WA_LOGS_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminWhatsappLogsTransactionFailedException();
    }
  }

  /**
   * @description Executes createLog operation.
   * @returns Promise resolving to the operation result.
   */
  async createLog(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminCommunicationWhatsappLogDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminWhatsappLogsValidationException('Invalid WhatsApp log payload');
    }
    const dto = plainToInstance(AdminCommunicationWhatsappLogCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminWhatsappLogsValidationException('Validation failed');
    if (!dto.recipientPhone.trim()) {
      throw new AdminWhatsappLogsValidationException('recipientPhone cannot be blank');
    }

    const ds = this.assertDb();
    try {
      const created = await ds.transaction(async (manager) =>
        this.repository.createLog(manager, {
          libraryId: validLibraryId,
          branchId: dto.branchId.toLowerCase(),
          memberId: dto.memberId?.toLowerCase() ?? null,
          templateId: dto.templateId?.toLowerCase() ?? null,
          recipientPhone: dto.recipientPhone.trim(),
          status: dto.status ?? 'QUEUED',
          messageType: dto.messageType?.trim() ?? null,
          dispatchMode: dto.dispatchMode?.trim() ?? null,
          messageContent: dto.messageContent?.trim() ?? null,
          providerMessageId: dto.providerMessageId?.trim() ?? null,
        }),
      );
      return { success: true, message: 'ADMIN.WA_LOG_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminWhatsappLogsTransactionFailedException();
    }
  }

  async updateStatus(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    branchId?: string,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappLogDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminWhatsappLogsValidationException('Invalid status payload');
    }
    const dto = plainToInstance(AdminCommunicationWhatsappLogStatusDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminWhatsappLogsValidationException('Validation failed');

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updateStatus(
        ds.manager,
        validLibraryId,
        validId,
        dto.status,
        dto.errorMessage?.trim(),
        dto.providerMessageId?.trim(),
        validBranchId,
      );
      return { success: true, message: 'ADMIN.WA_LOG_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminWhatsappLogsTransactionFailedException();
    }
  }
}
