// RESPONSIBILITY: Service orchestrating admin support ticket listing, detail, creation, announcements, audit, and outbox.
// FLOW: controllers -> AdminSettingsSupportService -> repositories -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { ADMIN_SETTINGS_SUPPORT_EVENTS } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-constants/admin-settings-support-events.constants.js';
import {
  ADMIN_SETTINGS_SUPPORT_MESSAGES,
  ADMIN_SETTINGS_SUPPORT_UUID_RE,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-constants/admin-settings-support.constants.js';
import {
  AdminSettingsSupportCreateTicketDto,
  AdminSettingsSupportListQueryDto,
  AdminSettingsSupportReplyDto,
  AdminSettingsSupportUpdateStatusDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-dto/admin-settings-support.dto.js';
import {
  AdminSettingsSupportDatabaseUnavailableException,
  AdminSettingsSupportIdempotencyConflictException,
  AdminSettingsSupportNotFoundException,
  AdminSettingsSupportTransactionFailedException,
  AdminSettingsSupportUnauthorizedException,
  AdminSettingsSupportValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-exceptions/admin-settings-support.exceptions.js';
import { extractSupportPgErrorCode } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support.mapper.js';
import {
  deleteAdminSupportAttachmentQuietly,
  readAdminSupportAttachmentBuffer,
  saveValidatedAdminSupportAttachment,
  type UploadedAdminSupportFileLike,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-attachment.helper.js';
import { AdminSettingsSupportReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-read.repository.js';
import { AdminSettingsSupportWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-write.repository.js';
import { executeTicketStatusUpdate } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-status.helper.js';
import { AdminSettingsSupportMapper } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-mappers/admin-settings-support.mapper.js';
import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminSettingsSupportAnnouncementDomain,
  AdminSettingsSupportTicketDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-support/support-domain/admin-settings-support.domain.js';
import type { AdminSettingsSupportActor } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-types/admin-settings-support.types.js';

@Injectable()
export class AdminSettingsSupportService {
  private readonly logger = new Logger(AdminSettingsSupportService.name);
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly readRepository: AdminSettingsSupportReadRepository,
    private readonly writeRepository: AdminSettingsSupportWriteRepository,
  ) {}

  private assertUuid(value: string | undefined, field: string): string {
    const trimmed = value?.trim();
    if (!trimmed || !ADMIN_SETTINGS_SUPPORT_UUID_RE.test(trimmed)) {
      throw new AdminSettingsSupportValidationException(`Valid ${field} UUID is required`, {
        [field]: [`Valid ${field} UUID is required`],
      });
    }
    return trimmed.toLowerCase();
  }

  private assertActor(actor?: AdminSettingsSupportActor): { actorId: string; actorRole: string } {
    const actorId = actor?.actorId?.trim();
    if (!actorId || !ADMIN_SETTINGS_SUPPORT_UUID_RE.test(actorId)) throw new AdminSettingsSupportUnauthorizedException();
    return { actorId: actorId.toLowerCase(), actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }

  private assertDb(): DataSource { if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminSettingsSupportDatabaseUnavailableException(); return this.dataSource; }
  private mapPgError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = extractSupportPgErrorCode(err);
    if (code === '23505') throw new AdminSettingsSupportIdempotencyConflictException('Support ticket conflict');
    if (code === '22P02' || code === '22003' || code === '23503' || code === '23514') throw new AdminSettingsSupportValidationException('Invalid database input or constraint violation');
    this.logger.error(`SETTINGS_SUPPORT_DB_ERROR code=${code || 'NONE'} name=${err instanceof Error ? err.name : 'UnknownError'}`);
    throw new AdminSettingsSupportTransactionFailedException();
  }

  /** Lists support tickets for a tenant with bounded pagination. */
  async listTickets(
    libraryId?: string,
    branchId?: string,
    query?: AdminSettingsSupportListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    let page = 1;
    let limit = 100;
    let offset = 0;
    try {
      ({ page, limit, offset } = parseNumberedPage({
        ...(query?.page !== undefined ? { page: query.page } : {}),
        ...(query?.limit !== undefined ? { limit: query.limit } : {}),
      }));
    } catch {
      throw new AdminSettingsSupportValidationException('Invalid pagination parameters');
    }
    try {
      const { items, total } = await this.readRepository.listByLibraryId(this.assertDb().manager, validLibraryId, validBranchId, limit, offset);
      return {
        success: true, message: ADMIN_SETTINGS_SUPPORT_MESSAGES.LISTED, data: items,
        meta: buildPaginationMeta(total, page, limit), requestId: randomUUID(), statusCode: HttpStatus.OK,
      };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Fetches a single support ticket scoped to the tenant and optional branch. */
  async getTicket(libraryId: string | undefined, ticketId: string, branchId?: string): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validTicketId = this.assertUuid(ticketId, 'ticketId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    try {
      const item = await this.readRepository.findById(this.assertDb().manager, validLibraryId, validTicketId, validBranchId);
      if (!item) throw new AdminSettingsSupportNotFoundException();
      return { success: true, message: ADMIN_SETTINGS_SUPPORT_MESSAGES.RETRIEVED, data: item, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Creates a support ticket atomically with verified actor, branch check, audit log, and outbox event. */
  async createTicket(
    libraryId: string | undefined,
    rawInput: unknown,
    actor?: AdminSettingsSupportActor,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') throw new AdminSettingsSupportValidationException('Invalid support ticket payload');
    const dto = plainToInstance(AdminSettingsSupportCreateTicketDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      const validationErrors: Record<string, string[]> = {};
      for (const err of errors) validationErrors[err.property] = Object.values(err.constraints ?? {});
      throw new AdminSettingsSupportValidationException('Validation failed', validationErrors);
    }
    if (dto.subject.trim().length === 0 || dto.description.trim().length === 0) {
      throw new AdminSettingsSupportValidationException('Subject and description must not be blank');
    }
    const requestId = randomUUID();
    try {
      return await this.assertDb().transaction(async (manager) => {
        const branchId = dto.branchId.toLowerCase();
        const branchOk = await this.readRepository.branchExists(manager, validLibraryId, branchId);
        if (!branchOk) throw new AdminSettingsSupportNotFoundException();
        const created = await this.writeRepository.createTicket(manager, {
          libraryId: validLibraryId, branchId, category: dto.category,
          subject: dto.subject.trim(), description: dto.description.trim(),
          priority: (dto.priority ?? 'MEDIUM').toUpperCase(),
          createdByUserId: verifiedActor.actorId, createdByRole: verifiedActor.actorRole,
        });
        await this.writeRepository.writeAuditLog(manager, {
          libraryId: validLibraryId, actorId: verifiedActor.actorId, actorRole: verifiedActor.actorRole,
          operation: ADMIN_SETTINGS_SUPPORT_EVENTS.TICKET_CREATED, resourceId: created.id, requestId,
          reason: `${created.ticketCode}: ${created.subject}`,
          newValue: { ticketCode: created.ticketCode, category: created.category, priority: created.priority, status: created.status },
        });
        await this.writeRepository.writeOutboxEvent(manager, {
          eventType: ADMIN_SETTINGS_SUPPORT_EVENTS.TICKET_CREATED, aggregateId: created.id,
          payload: { libraryId: validLibraryId, branchId, ticketId: created.id, ticketCode: created.ticketCode, actorId: verifiedActor.actorId, requestId },
        });
        return { success: true, message: ADMIN_SETTINGS_SUPPORT_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Lists active platform announcements published for this tenant library. */
  async listAnnouncements(libraryId?: string): Promise<ApiSuccess<AdminSettingsSupportAnnouncementDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    try {
      const items = await this.readRepository.listAnnouncements(this.assertDb().manager, validLibraryId, 25);
      return { success: true, message: ADMIN_SETTINGS_SUPPORT_MESSAGES.ANNOUNCEMENTS_LISTED, data: items, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Uploads a verified PNG/JPG/WEBP/PDF attachment (<= 5 MB) to an existing admin support ticket. */
  async uploadTicketAttachment(
    libraryId: string | undefined,
    ticketId: string,
    file: UploadedAdminSupportFileLike | undefined,
    branchId?: string,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validTicketId = this.assertUuid(ticketId, 'ticketId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const savedMeta = await saveValidatedAdminSupportAttachment(validLibraryId, file, this.assertDb().manager);
    try {
      const { ticket, previousStorageKey } = await this.assertDb().transaction((manager) =>
        this.writeRepository.attachFileToTicket(manager, validLibraryId, validTicketId, validBranchId, savedMeta),
      );
      if (previousStorageKey && previousStorageKey !== savedMeta.storageKey) {
        await deleteAdminSupportAttachmentQuietly(validLibraryId, previousStorageKey);
      }
      return { success: true, message: ADMIN_SETTINGS_SUPPORT_MESSAGES.ATTACHMENT_UPLOADED, data: ticket, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      await deleteAdminSupportAttachmentQuietly(validLibraryId, savedMeta.storageKey);
      this.mapPgError(err);
    }
  }

  /** Appends an authenticated admin reply to an existing support ticket atomically. */
  async replyToTicket(
    libraryId: string | undefined,
    ticketId: string,
    rawInput: unknown,
    actor?: AdminSettingsSupportActor,
    branchId?: string,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validTicketId = this.assertUuid(ticketId, 'ticketId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (!rawInput || typeof rawInput !== 'object') throw new AdminSettingsSupportValidationException('Invalid reply payload');
    const dto = plainToInstance(AdminSettingsSupportReplyDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0 || dto.message.trim().length < 2) {
      throw new AdminSettingsSupportValidationException('Reply message must be 2–4000 characters');
    }
    const requestId = randomUUID();
    try {
      return await this.assertDb().transaction(async (manager) => {
        const updated = await this.writeRepository.addReplyToTicket(
          manager, validLibraryId, validTicketId, validBranchId, verifiedActor.actorId, dto.message.trim(),
        );
        await this.writeRepository.writeAuditLog(manager, {
          libraryId: validLibraryId, actorId: verifiedActor.actorId, actorRole: verifiedActor.actorRole,
          operation: ADMIN_SETTINGS_SUPPORT_EVENTS.TICKET_REPLIED, resourceId: updated.id, requestId,
          reason: `Reply added to ${updated.ticketCode}`,
          newValue: { ticketCode: updated.ticketCode, repliesCount: updated.repliesCount },
        });
        await this.writeRepository.writeOutboxEvent(manager, {
          eventType: ADMIN_SETTINGS_SUPPORT_EVENTS.TICKET_REPLIED, aggregateId: updated.id,
          payload: { libraryId: validLibraryId, ticketId: updated.id, ticketCode: updated.ticketCode, actorId: verifiedActor.actorId, requestId },
        });
        return { success: true, message: ADMIN_SETTINGS_SUPPORT_MESSAGES.REPLIED, data: updated, requestId, statusCode: HttpStatus.OK };
      });
    } catch (err) {
      this.mapPgError(err);
    }
  }

  /** Closes or reopens an admin support ticket atomically with audit log and outbox event. */
  async updateTicketStatus(
    libraryId: string | undefined, ticketId: string, rawInput: unknown, actor?: AdminSettingsSupportActor, branchId?: string,
  ): Promise<ApiSuccess<AdminSettingsSupportTicketDomain>> {
    const verifiedActor = this.assertActor(actor);
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validTicketId = this.assertUuid(ticketId, 'ticketId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const dto = rawInput && typeof rawInput === 'object' ? plainToInstance(AdminSettingsSupportUpdateStatusDto, rawInput) : null;
    if (!dto || validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }).length > 0) throw new AdminSettingsSupportValidationException('Status must be OPEN or CLOSED');
    const requestId = randomUUID();
    try {
      const ticket = await this.assertDb().transaction((manager) => executeTicketStatusUpdate(manager, this.writeRepository, new AdminSettingsSupportMapper(), {
        libraryId: validLibraryId, ticketId: validTicketId, branchId: validBranchId, status: dto.status,
        actorId: verifiedActor.actorId, actorRole: verifiedActor.actorRole, eventType: ADMIN_SETTINGS_SUPPORT_EVENTS.TICKET_STATUS_UPDATED, requestId,
      }));
      return { success: true, message: ADMIN_SETTINGS_SUPPORT_MESSAGES.STATUS_UPDATED, data: ticket, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.mapPgError(err); }
  }

  /** Streams a verified attachment buffer scoped to the tenant and optional branch. */
  async downloadTicketAttachment(
    libraryId: string | undefined,
    ticketId: string,
    branchId?: string,
  ): Promise<{ buffer: Buffer; displayName: string; mimeType: string }> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validTicketId = this.assertUuid(ticketId, 'ticketId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    try {
      const meta = await this.readRepository.getAttachmentMeta(this.assertDb().manager, validLibraryId, validTicketId, validBranchId);
      if (!meta) throw new AdminSettingsSupportNotFoundException();
      const buffer = await readAdminSupportAttachmentBuffer(validLibraryId, meta.storageKey);
      return { buffer, displayName: meta.displayName, mimeType: meta.mimeType };
    } catch (err) {
      this.mapPgError(err);
    }
  }
}
