// RESPONSIBILITY: Service orchestrating tenant- and branch-scoped support tickets, replies, status transitions, announcements, and honest system status.
// FLOW: controllers -> ManagerSettingsHelpSupportService -> guard helper | ManagerSettingsHelpSupportRepository

import { Inject, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_SYSTEM_STATUS_PROBE,
  type ManagerSystemStatusProbePort,
} from '@/backend-manager/manager-core/manager-ports/manager-system-status-probe.port.js';
export { MANAGER_SYSTEM_STATUS_PROBE, type ManagerSystemStatusProbePort };

import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';
import { ManagerSettingsHelpSupportRepository } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support.repository.js';
import {
  deleteSupportAttachmentQuietly,
  readSupportAttachmentBuffer,
  saveValidatedSupportAttachment,
  type UploadedSupportFileLike,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-attachment.helper.js';
import {
  assertSupportDb,
  assertSupportUuid,
  resolveScopedSupportBranch,
  resolveSupportRequestId,
  runSupportOp,
  sanitizeSupportText,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-services/manager-settings-help-support-guard.helper.js';
import { ManagerSettingsHelpSupportValidationException } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-exceptions/manager-settings-help-support.exceptions.js';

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
  ReplyManagerSupportTicketDto,
  UpdateManagerSupportTicketStatusDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-dto/manager-settings-help-support.dto.js';
import type { ManagerHelpSupportActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-types/manager-settings-help-support.types.js';

/** Orchestrates support ticket lifecycle, announcements, and honest dependency probes. */
@Injectable()
export class ManagerSettingsHelpSupportService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerSettingsHelpSupportRepository,
    @Optional() @Inject(MANAGER_SYSTEM_STATUS_PROBE) private readonly systemProbe?: ManagerSystemStatusProbePort,
  ) {}

  async listTickets(
    libraryId: string | undefined, query: ManagerHelpSupportQueryDto, actor: ManagerHelpSupportActorContext = {},
  ): Promise<ApiSuccess<ManagerSupportTicketDomain[]>> {
    const validLibraryId = assertSupportUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedSupportBranch(query.branchId, actor);
    const ds = assertSupportDb(this.dataSource);
    return runSupportOp(async () => {
      const result = await this.repository.listTickets(ds.manager, validLibraryId, query, scopedBranchId);
      return {
        success: true, message: 'MANAGER.SUPPORT.TICKETS_LISTED', data: result.items,
        meta: buildPaginationMeta(result.total, result.page, result.limit),
        requestId: resolveSupportRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async getTicketById(
    libraryId: string | undefined, id: string, actor: ManagerHelpSupportActorContext = {},
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    const validLibraryId = assertSupportUuid(libraryId, 'libraryId');
    const validId = assertSupportUuid(id, 'id');
    const scopedBranchId = resolveScopedSupportBranch(undefined, actor);
    const ds = assertSupportDb(this.dataSource);
    return runSupportOp(async () => ({
      success: true, message: 'MANAGER.SUPPORT.TICKET_LOADED',
      data: await this.repository.getTicketById(ds.manager, validLibraryId, validId, scopedBranchId),
      requestId: resolveSupportRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async createTicket(
    libraryId: string | undefined, dto: CreateManagerSupportTicketDto, actor: ManagerHelpSupportActorContext = {},
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    const validLibraryId = assertSupportUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedSupportBranch(dto.branchId, actor);
    const ds = assertSupportDb(this.dataSource);
    return runSupportOp(async () => ({
      success: true, message: 'MANAGER.SUPPORT.TICKET_CREATED',
      data: await ds.transaction((em) => this.repository.createTicket(em, validLibraryId, dto, scopedBranchId, actor)),
      requestId: resolveSupportRequestId(actor), statusCode: HttpStatus.CREATED,
    }));
  }

  async replyToTicket(
    libraryId: string | undefined, ticketId: string, dto: ReplyManagerSupportTicketDto, actor: ManagerHelpSupportActorContext = {},
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    const validLibraryId = assertSupportUuid(libraryId, 'libraryId');
    const validTicketId = assertSupportUuid(ticketId, 'ticketId');
    const scopedBranchId = resolveScopedSupportBranch(undefined, actor);
    const message = sanitizeSupportText(dto.message, 4000);
    if (!message || message.length < 2) throw new ManagerSettingsHelpSupportValidationException('Reply message must be at least 2 characters');
    const ds = assertSupportDb(this.dataSource);
    return runSupportOp(async () => ({
      success: true, message: 'MANAGER.SUPPORT.TICKET_REPLIED',
      data: await ds.transaction((em) => this.repository.replyToTicket(em, validLibraryId, validTicketId, scopedBranchId, message, actor)),
      requestId: resolveSupportRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async updateTicketStatus(
    libraryId: string | undefined, ticketId: string, dto: UpdateManagerSupportTicketStatusDto, actor: ManagerHelpSupportActorContext = {},
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    const validLibraryId = assertSupportUuid(libraryId, 'libraryId');
    const validTicketId = assertSupportUuid(ticketId, 'ticketId');
    const scopedBranchId = resolveScopedSupportBranch(undefined, actor);
    const ds = assertSupportDb(this.dataSource);
    return runSupportOp(async () => ({
      success: true,
      message: dto.status === 'CLOSED' ? 'MANAGER.SUPPORT.TICKET_CLOSED' : 'MANAGER.SUPPORT.TICKET_REOPENED',
      data: await ds.transaction((em) => this.repository.updateTicketStatus(em, validLibraryId, validTicketId, scopedBranchId, dto.status, actor)),
      requestId: resolveSupportRequestId(actor), statusCode: HttpStatus.OK,
    }));
  }

  async uploadTicketAttachment(
    libraryId: string | undefined, ticketId: string, file: UploadedSupportFileLike | undefined, actor: ManagerHelpSupportActorContext = {},
  ): Promise<ApiSuccess<ManagerSupportTicketDomain>> {
    const validLibraryId = assertSupportUuid(libraryId, 'libraryId');
    const validTicketId = assertSupportUuid(ticketId, 'ticketId');
    const scopedBranchId = resolveScopedSupportBranch(undefined, actor);
    const ds = assertSupportDb(this.dataSource);

    // Authorize ticket ownership BEFORE persisting file bytes to disk (blocks unauthorized disk I/O DoS).
    await runSupportOp(() => this.repository.assertTicketWritable(ds.manager, validLibraryId, validTicketId, scopedBranchId));

    const savedMeta = await saveValidatedSupportAttachment(validLibraryId, file, ds.manager);
    try {
      const result = await runSupportOp(() =>
        ds.transaction((em) => this.repository.attachFileToTicket(em, validLibraryId, validTicketId, scopedBranchId, savedMeta)),
      );
      if (result.previousStorageKey) {
        await deleteSupportAttachmentQuietly(validLibraryId, result.previousStorageKey);
      }
      return {
        success: true, message: 'MANAGER.SUPPORT.ATTACHMENT_UPLOADED',
        data: result.ticket, requestId: resolveSupportRequestId(actor), statusCode: HttpStatus.OK,
      };
    } catch (err) {
      await deleteSupportAttachmentQuietly(validLibraryId, savedMeta.storageKey);
      throw err;
    }
  }

  async downloadTicketAttachment(
    libraryId: string | undefined, ticketId: string, actor: ManagerHelpSupportActorContext = {},
  ): Promise<{ buffer: Buffer; displayName: string; mimeType: string; sizeBytes: number }> {
    const validLibraryId = assertSupportUuid(libraryId, 'libraryId');
    const validTicketId = assertSupportUuid(ticketId, 'ticketId');
    const scopedBranchId = resolveScopedSupportBranch(undefined, actor);
    const ds = assertSupportDb(this.dataSource);
    return runSupportOp(async () => {
      const meta = await this.repository.getTicketAttachmentMeta(ds.manager, validLibraryId, validTicketId, scopedBranchId);
      const buffer = await readSupportAttachmentBuffer(validLibraryId, meta.storageKey);
      return { buffer, displayName: meta.displayName, mimeType: meta.mimeType, sizeBytes: meta.sizeBytes };
    });
  }

  async listAnnouncements(
    libraryId: string | undefined, query: ManagerHelpSupportQueryDto, actor: ManagerHelpSupportActorContext = {},
  ): Promise<ApiSuccess<ManagerSupportAnnouncementDomain[]>> {
    const validLibraryId = assertSupportUuid(libraryId, 'libraryId');
    const scopedBranchId = resolveScopedSupportBranch(query.branchId, actor);
    const ds = assertSupportDb(this.dataSource);
    return runSupportOp(async () => {
      const result = await this.repository.listAnnouncements(ds.manager, validLibraryId, query, scopedBranchId);
      return {
        success: true, message: 'MANAGER.SUPPORT.ANNOUNCEMENTS_LISTED', data: result.items,
        meta: buildPaginationMeta(result.total, result.page, result.limit),
        requestId: resolveSupportRequestId(actor), statusCode: HttpStatus.OK,
      };
    });
  }

  async getSystemStatus(
    libraryId?: string, actor: ManagerHelpSupportActorContext = {},
  ): Promise<ApiSuccess<ManagerSystemStatusDomain>> {
    assertSupportUuid(libraryId, 'libraryId');
    let dbConnected = false;
    if (this.dataSource?.isInitialized) {
      try { await this.dataSource.manager.query('SELECT 1 AS ok'); dbConnected = true; } catch { dbConnected = false; }
    }
    let redisStatus: 'OPERATIONAL' | 'DEGRADED' | null = null;
    let outboxStatus: 'OPERATIONAL' | 'DEGRADED' | null = null;
    if (this.systemProbe) {
      try {
        const probe = await this.systemProbe.check();
        redisStatus = probe.redis ? 'OPERATIONAL' : 'DEGRADED';
        outboxStatus = probe.outboxWorkersActive ? 'OPERATIONAL' : 'DEGRADED';
      } catch {
        redisStatus = 'DEGRADED';
        outboxStatus = 'DEGRADED';
      }
    }
    return {
      success: true, message: 'MANAGER.SUPPORT.SYSTEM_STATUS_LOADED',
      data: {
        databaseConnected: dbConnected,
        serverTimeUtc: new Date().toISOString(),
        services: [
          { name: 'PostgreSQL Database Connectivity', status: dbConnected ? 'OPERATIONAL' : 'DEGRADED' },
          ...(redisStatus ? [{ name: 'Redis Cache & Distributed Lock', status: redisStatus }] : []),
          ...(outboxStatus ? [{ name: 'Outbox Relay Workers', status: outboxStatus }] : []),
        ],
      },
      requestId: resolveSupportRequestId(actor), statusCode: HttpStatus.OK,
    };
  }
}
