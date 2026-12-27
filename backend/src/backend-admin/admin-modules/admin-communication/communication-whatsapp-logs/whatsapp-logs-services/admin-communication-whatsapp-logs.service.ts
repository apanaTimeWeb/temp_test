// RESPONSIBILITY: Service orchestrating WhatsApp dispatch logs, date bounds, phone redaction, audit_logs, and outbox_events.
// FLOW: controllers -> AdminCommunicationWhatsappLogsService -> DataSource | repository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync, type ValidationError } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_WA_LOGS_EVENTS,
  ADMIN_WA_LOGS_MESSAGES,
  ADMIN_WA_LOGS_UUID_RE,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';
import {
  AdminCommunicationWhatsappLogCreateDto,
  AdminCommunicationWhatsappLogStatusDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-dto/admin-communication-whatsapp-logs.dto.js';
import {
  AdminWhatsappLogsConflictException,
  AdminWhatsappLogsDatabaseUnavailableException,
  AdminWhatsappLogsNotFoundException,
  AdminWhatsappLogsTransactionFailedException,
  AdminWhatsappLogsUnauthorizedException,
  AdminWhatsappLogsValidationException,
  type AdminWhatsappLogFieldError,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/admin-communication-whatsapp-logs.exceptions.js';
import {
  isValidCalendarDate,
  maskPhoneForAudit,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-mappers/admin-communication-whatsapp-logs.mapper.js';
import { AdminWhatsappDeliveryStatus } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-repositories/admin-communication-whatsapp-logs-log.entity.js';
import { AdminCommunicationWhatsappLogsRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-repositories/admin-communication-whatsapp-logs.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminCommunicationWhatsappLogDomain,
  AdminCommunicationWhatsappLogsSummaryDomain,
  AdminWhatsappDeliveryStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';

export interface AdminWhatsappLogActorMeta {
  readonly actorId?: string;
  readonly actorRole?: string;
}

function flattenErrors(errors: ValidationError[], prefix = ''): AdminWhatsappLogFieldError[] {
  const out: AdminWhatsappLogFieldError[] = [];
  for (const err of errors) {
    const field = prefix ? `${prefix}.${err.property}` : err.property;
    if (err.constraints) {
      for (const message of Object.values(err.constraints)) out.push({ field, message });
    }
    if (err.children && err.children.length > 0) out.push(...flattenErrors(err.children, field));
  }
  return out;
}

/** Orchestrates tenant-scoped WhatsApp delivery audit logs with masked audit/outbox events. */
@Injectable()
export class AdminCommunicationWhatsappLogsService {
  private readonly logger = new Logger(AdminCommunicationWhatsappLogsService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminCommunicationWhatsappLogsRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_WA_LOGS_UUID_RE.test(t)) {
      throw new AdminWhatsappLogsValidationException(`Valid ${field} UUID is required`, [{ field, message: `Valid ${field} UUID is required` }]);
    }
    return t;
  }

  private assertActor(actor?: AdminWhatsappLogActorMeta): { actorId: string; actorRole: string } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_WA_LOGS_UUID_RE.test(actorId)) {
      throw new AdminWhatsappLogsUnauthorizedException('Authenticated actor identity is required');
    }
    return { actorId, actorRole: actor?.actorRole?.trim() || 'ADMIN' };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminWhatsappLogsDatabaseUnavailableException();
    return this.dataSource;
  }

  private runInTx<T>(ds: DataSource, work: (m: EntityManager) => Promise<T>): Promise<T> {
    return typeof ds.transaction === 'function' ? ds.transaction(work) : work(ds.manager);
  }

  private handleDbError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const e = err as { name?: string; code?: string; driverError?: { code?: string } };
    const code = e?.code ?? e?.driverError?.code;
    const errName = typeof e?.name === 'string' && e.name ? e.name : 'UnknownError';
    this.logger.warn(`WA_LOGS_DB_ERROR name=${errName} pgCode=${code ?? 'none'}`);
    if (code === '23505') throw new AdminWhatsappLogsConflictException('WhatsApp log conflict');
    if (code === '22P02' || code === '22001' || code === '22003' || code === '22023' || code === '23503' || code === '23514') {
      throw new AdminWhatsappLogsValidationException('Invalid input value or reference');
    }
    throw new AdminWhatsappLogsTransactionFailedException();
  }

  private async writeAuditAndOutbox(
    m: EntityManager, libraryId: string, actor: { actorId: string; actorRole: string }, op: string,
    id: string, requestId: string, oldVal: Record<string, unknown> | null, newVal: Record<string, unknown> | null,
    payload: Record<string, unknown>,
  ): Promise<void> {
    await this.repository.insertAuditLog(m, { libraryId, actorId: actor.actorId, actorRole: actor.actorRole, operation: op, resourceId: id, requestId, oldValue: oldVal, newValue: newVal });
    await this.repository.insertOutboxEvent(m, { eventType: op, aggregateId: id, payload });
  }

  async listLogs(
    libraryId?: string, branchId?: string, status?: AdminWhatsappDeliveryStatusType,
    messageType?: string, page?: number, limit?: number, search?: string,
    dispatchMode?: string, dateFrom?: string, dateTo?: string,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappLogDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    if (dateFrom && !isValidCalendarDate(dateFrom)) {
      throw new AdminWhatsappLogsValidationException('dateFrom must be a valid calendar date', [{ field: 'dateFrom', message: 'Invalid calendar date' }]);
    }
    if (dateTo && !isValidCalendarDate(dateTo)) {
      throw new AdminWhatsappLogsValidationException('dateTo must be a valid calendar date', [{ field: 'dateTo', message: 'Invalid calendar date' }]);
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      throw new AdminWhatsappLogsValidationException('dateFrom cannot be after dateTo', [{ field: 'dateTo', message: 'dateTo must be >= dateFrom' }]);
    }
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listLogs(ds.manager, {
        libraryId: validLibraryId, branchId: validBranchId, status, messageType: messageType?.trim() || undefined,
        dispatchMode: dispatchMode?.trim() || undefined, dateFrom, dateTo, page: safePage, limit: safeLimit, search: search?.trim() || undefined,
      });
      return { success: true, message: ADMIN_WA_LOGS_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }

  async getSummary(
    libraryId?: string,
    branchId?: string,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappLogsSummaryDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const ds = this.assertDb();
    try {
      const summary = await this.repository.getSummary(ds.manager, validLibraryId, validBranchId);
      return { success: true, message: ADMIN_WA_LOGS_MESSAGES.LISTED, data: summary, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }

  async createLog(libraryId: string | undefined, rawInput: unknown, actor?: AdminWhatsappLogActorMeta): Promise<ApiSuccess<AdminCommunicationWhatsappLogDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const trustedActor = this.assertActor(actor);
    if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
      throw new AdminWhatsappLogsValidationException('Invalid WhatsApp log payload', [{ field: 'body', message: 'Expected JSON object' }]);
    }
    const dto = plainToInstance(AdminCommunicationWhatsappLogCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminWhatsappLogsValidationException('Validation failed', flattenErrors(errors));
    const recipientPhone = dto.recipientPhone.trim();
    if (!recipientPhone) throw new AdminWhatsappLogsValidationException('recipientPhone cannot be blank', [{ field: 'recipientPhone', message: 'Cannot be blank' }]);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const created = await this.runInTx(ds, async (manager) => {
        const requestedBranchId = dto.branchId?.toLowerCase();
        const targetBranchId = requestedBranchId ?? (await this.repository.resolveDefaultBranchId(manager, validLibraryId));
        if (!targetBranchId) {
          throw new AdminWhatsappLogsNotFoundException('No active branch found for this library');
        }
        if (requestedBranchId && !(await this.repository.branchBelongsToLibrary(manager, validLibraryId, targetBranchId))) {
          throw new AdminWhatsappLogsNotFoundException('Referenced branch does not exist for this library');
        }
        const safeMemberId = dto.memberId?.toLowerCase() ?? null;
        if (safeMemberId && !(await this.repository.memberBelongsToBranch(manager, validLibraryId, targetBranchId, safeMemberId))) {
          throw new AdminWhatsappLogsNotFoundException('Referenced member does not exist in this branch');
        }
        const safeTemplateId = dto.templateId?.toLowerCase() ?? null;
        if (safeTemplateId && !(await this.repository.templateBelongsToLibrary(manager, validLibraryId, safeTemplateId))) {
          throw new AdminWhatsappLogsNotFoundException('Referenced WhatsApp template does not exist for this library');
        }
        const row = await this.repository.createLog(manager, {
          libraryId: validLibraryId, branchId: targetBranchId, memberId: safeMemberId,
          templateId: safeTemplateId, recipientPhone, status: AdminWhatsappDeliveryStatus.QUEUED,
          messageType: dto.messageType?.trim() ?? null, dispatchMode: dto.dispatchMode?.trim() ?? null,
          messageContent: dto.messageContent?.trim() ?? null, providerMessageId: null,
        });
        const maskedPhone = maskPhoneForAudit(row.recipientPhone);
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_WA_LOGS_EVENTS.DISPATCHED, row.id, requestId, null,
          { status: row.status, messageType: row.messageType, recipientPhoneMasked: maskedPhone },
          { libraryId: validLibraryId, branchId: row.branchId, logId: row.id, status: row.status, recipientPhoneMasked: maskedPhone });
        return row;
      });
      return { success: true, message: ADMIN_WA_LOGS_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) { this.handleDbError(err); }
  }

  async updateStatus(libraryId: string | undefined, id: string, rawInput: unknown, branchId?: string, actor?: AdminWhatsappLogActorMeta): Promise<ApiSuccess<AdminCommunicationWhatsappLogDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = branchId?.trim() ? this.assertUuid(branchId, 'branchId') : undefined;
    const trustedActor = this.assertActor(actor);
    if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
      throw new AdminWhatsappLogsValidationException('Invalid status payload', [{ field: 'body', message: 'Expected JSON object' }]);
    }
    const dto = plainToInstance(AdminCommunicationWhatsappLogStatusDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminWhatsappLogsValidationException('Validation failed', flattenErrors(errors));
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const updated = await this.runInTx(ds, async (manager) => {
        const before = await this.repository.getByIdForUpdate(manager, validLibraryId, validId, validBranchId);
        if (!before) throw new AdminWhatsappLogsNotFoundException();
        const allowedTransitions: Readonly<Record<string, ReadonlyArray<string>>> = {
          QUEUED: ['SENT', 'FAILED'],
          SENT: ['DELIVERED', 'READ', 'FAILED'],
          DELIVERED: ['READ'],
          READ: [],
          FAILED: [],
        };
        if (before.status !== dto.status && !(allowedTransitions[before.status] ?? []).includes(dto.status)) {
          throw new AdminWhatsappLogsConflictException(`Invalid WhatsApp delivery status transition: ${before.status} -> ${dto.status}`);
        }
        const row = await this.repository.updateStatus(manager, validLibraryId, validId, dto.status, dto.errorMessage?.trim(), dto.providerMessageId?.trim(), validBranchId);
        if (!row) throw new AdminWhatsappLogsNotFoundException();
        await this.writeAuditAndOutbox(manager, validLibraryId, trustedActor, ADMIN_WA_LOGS_EVENTS.STATUS_UPDATED, row.id, requestId,
          { status: before.status }, { status: row.status },
          { libraryId: validLibraryId, branchId: row.branchId, logId: row.id, status: row.status });
        return row;
      });
      return { success: true, message: ADMIN_WA_LOGS_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
    } catch (err) { this.handleDbError(err); }
  }
}
