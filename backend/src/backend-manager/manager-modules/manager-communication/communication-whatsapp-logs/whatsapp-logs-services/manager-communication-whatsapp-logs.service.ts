// RESPONSIBILITY: Service orchestrating tenant/branch-scoped WhatsApp log reads, bounded CSV export, and resend transactions.
// FLOW: controllers -> ManagerCommunicationWhatsappLogsService -> DataSource | read/write repositories

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_WHATSAPP_LOGS_LIMITS,
  MANAGER_WHATSAPP_LOGS_MESSAGES,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';
import { ManagerCommunicationWhatsappLogsForbiddenException } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/manager-communication-whatsapp-logs.exceptions.js';
import { ManagerCommunicationWhatsappLogsReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs-read.repository.js';
import { ManagerCommunicationWhatsappLogsRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs.repository.js';
import {
  assertWaDb,
  assertWaUuid,
  escapeCsvCell,
  normalizeWaStatusFilter,
  resolveScopedWaBranch,
  resolveWaRequestId,
  runWaOp,
  sanitizeWaSearch,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-services/manager-communication-whatsapp-logs-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerWhatsappLogDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.js';
import type {
  BulkQueueManagerWhatsappDto,
  CreateManualWhatsappLogDto,
  ManagerWhatsappLogsQueryDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-dto/manager-communication-whatsapp-logs.dto.js';
import type {
  ManagerWhatsappLogsActorContext,
  ManagerWhatsappLogsCsvResult,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-types/manager-communication-whatsapp-logs.types.js';

@Injectable()
export class ManagerCommunicationWhatsappLogsService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerCommunicationWhatsappLogsRepository,
    private readonly readRepository: ManagerCommunicationWhatsappLogsReadRepository,
  ) {}

  private async ensureBranchAccess(manager: EntityManager, libraryId: string, branchId?: string): Promise<void> {
    if (!branchId) return;
    const owned = await this.readRepository.branchBelongsToLibrary(manager, libraryId, branchId);
    if (!owned) {
      throw new ManagerCommunicationWhatsappLogsForbiddenException('Branch does not belong to this library');
    }
  }

  async listLogs(
    libraryId: string | undefined,
    query: ManagerWhatsappLogsQueryDto,
    actor: ManagerWhatsappLogsActorContext = {},
  ): Promise<ApiSuccess<ManagerWhatsappLogDomain[]>> {
    const validLibraryId = assertWaUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedWaBranch(query.branchId, actor);
    const status = normalizeWaStatusFilter(query.status);
    const search = sanitizeWaSearch(query.search);
    const ds = assertWaDb(this.dataSource);

    return runWaOp(async () => {
      await this.ensureBranchAccess(ds.manager, validLibraryId, scopedBranchId);
      const res = await this.readRepository.listLogs(ds.manager, validLibraryId, {
        branchId: scopedBranchId,
        status,
        messageType: query.messageType,
        dispatchMode: query.dispatchMode,
        dateFrom: query.dateFrom,
        dateTo: query.dateTo,
        search,
        page: query.page,
        limit: query.limit,
      });
      return {
        success: true,
        message: MANAGER_WHATSAPP_LOGS_MESSAGES.LISTED,
        data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolveWaRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async exportCsv(
    libraryId: string | undefined,
    query: ManagerWhatsappLogsQueryDto,
    actor: ManagerWhatsappLogsActorContext = {},
  ): Promise<ApiSuccess<ManagerWhatsappLogsCsvResult>> {
    const validLibraryId = assertWaUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedWaBranch(query.branchId, actor);
    const status = normalizeWaStatusFilter(query.status);
    const search = sanitizeWaSearch(query.search);
    const ds = assertWaDb(this.dataSource);

    return runWaOp(async () => {
      await this.ensureBranchAccess(ds.manager, validLibraryId, scopedBranchId);
      const collected: ManagerWhatsappLogDomain[] = [];
      let totalMatching = 0;
      let page = 1;
      while (collected.length < MANAGER_WHATSAPP_LOGS_LIMITS.CSV_MAX_ROWS) {
        const res = await this.readRepository.listLogs(ds.manager, validLibraryId, {
          branchId: scopedBranchId,
          status,
          messageType: query.messageType,
          dispatchMode: query.dispatchMode,
          dateFrom: query.dateFrom,
          dateTo: query.dateTo,
          search,
          page,
          limit: MANAGER_WHATSAPP_LOGS_LIMITS.CSV_PAGE_SIZE,
        });
        totalMatching = res.total;
        collected.push(...res.items);
        if (collected.length >= res.total || res.items.length === 0) break;
        page += 1;
      }
      const rows = collected.slice(0, MANAGER_WHATSAPP_LOGS_LIMITS.CSV_MAX_ROWS);
      const businessDate = await this.readRepository.resolveTenantBusinessDate(ds.manager, validLibraryId);
      const header = ['Recipient', 'Phone', 'Type', 'Mode', 'Status', 'Created At'].map(escapeCsvCell).join(',');
      const lines = rows.map((r) =>
        [
          escapeCsvCell(r.studentName ?? ''),
          escapeCsvCell(r.recipientPhone),
          escapeCsvCell(r.messageType),
          escapeCsvCell(r.dispatchMode),
          escapeCsvCell(r.status),
          escapeCsvCell(r.createdAt),
        ].join(','),
      );
      return {
        success: true,
        message: MANAGER_WHATSAPP_LOGS_MESSAGES.EXPORTED,
        data: {
          filename: `manager-whatsapp-logs-${businessDate}.csv`,
          csv: `\uFEFF${[header, ...lines].join('\r\n')}`,
          count: rows.length,
          totalMatching,
          truncated: totalMatching > rows.length,
        },
        requestId: resolveWaRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async resendMessage(
    libraryId: string | undefined,
    id: string,
    actor: ManagerWhatsappLogsActorContext = {},
  ): Promise<ApiSuccess<ManagerWhatsappLogDomain>> {
    const validLibraryId = assertWaUuid(libraryId, 'libraryId');
    const validId = assertWaUuid(id, 'id');
    const ds = assertWaDb(this.dataSource);

    return runWaOp(async () => ({
      success: true,
      message: MANAGER_WHATSAPP_LOGS_MESSAGES.QUEUED,
      data: await ds.transaction((em) => this.repository.resendMessage(em, validLibraryId, validId, actor)),
      requestId: resolveWaRequestId(actor),
      statusCode: HttpStatus.CREATED,
    }));
  }

  async logManualMessage(
    libraryId: string | undefined,
    dto: CreateManualWhatsappLogDto,
    actor: ManagerWhatsappLogsActorContext = {},
  ): Promise<ApiSuccess<ManagerWhatsappLogDomain>> {
    const validLibraryId = assertWaUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedWaBranch(dto.branchId, actor);
    const validBranchId = assertWaUuid(scopedBranchId, 'branchId');
    const ds = assertWaDb(this.dataSource);

    return runWaOp(async () => ({
      success: true,
      message: MANAGER_WHATSAPP_LOGS_MESSAGES.QUEUED,
      data: await ds.transaction(async (em) => {
        await this.ensureBranchAccess(em, validLibraryId, validBranchId);
        return this.repository.logManualMessage(em, validLibraryId, validBranchId, dto, actor);
      }),
      requestId: resolveWaRequestId(actor),
      statusCode: HttpStatus.CREATED,
    }));
  }

  async bulkQueueMessages(
    libraryId: string | undefined,
    dto: BulkQueueManagerWhatsappDto,
    actor: ManagerWhatsappLogsActorContext = {},
  ): Promise<ApiSuccess<{ queuedIds: string[]; queuedCount: number; skippedCount: number; providerStatus: 'CONFIGURED' | 'PROVIDER_NOT_CONFIGURED' }>> {
    const validLibraryId = assertWaUuid(libraryId, 'libraryId');
    const validBranchId = assertWaUuid(dto.branchId, 'branchId');
    const ds = assertWaDb(this.dataSource);

    return runWaOp(async () => ({
      success: true,
      message: MANAGER_WHATSAPP_LOGS_MESSAGES.QUEUED,
      data: await ds.transaction(async (em) => {
        await this.ensureBranchAccess(em, validLibraryId, validBranchId);
        return this.repository.bulkQueueMessages(em, validLibraryId, { ...dto, branchId: validBranchId }, actor);
      }),
      requestId: resolveWaRequestId(actor),
      statusCode: HttpStatus.ACCEPTED,
    }));
  }
}
