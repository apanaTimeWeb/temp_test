// RESPONSIBILITY: Service orchestrating WhatsApp templates CRUD with strict tenant/actor auth, transactions, locking, audit & outbox.
// FLOW: controllers -> AdminCommunicationWhatsappTemplatesService -> DataSource | AdminCommunicationWhatsappTemplatesRepository

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  ADMIN_WA_TEMPLATES_DEFAULT_DISPATCH_MODE,
  ADMIN_WA_TEMPLATES_EVENT_SCHEMA_VERSION,
  ADMIN_WA_TEMPLATES_EVENTS,
  ADMIN_WA_TEMPLATES_MESSAGES,
  ADMIN_WA_TEMPLATES_UUID_REGEX,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.js';
import {
  AdminCommunicationWhatsappTemplateCreateDto,
  AdminCommunicationWhatsappTemplateUpdateDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-dto/admin-communication-whatsapp-templates.dto.js';
import {
  AdminWhatsappTemplatesConflictException,
  AdminWhatsappTemplatesDatabaseUnavailableException,
  AdminWhatsappTemplatesNotFoundException,
  AdminWhatsappTemplatesTransactionFailedException,
  AdminWhatsappTemplatesUnauthorizedException,
  AdminWhatsappTemplatesValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/admin-communication-whatsapp-templates.exceptions.js';
import { AdminCommunicationWhatsappTemplatesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-repositories/admin-communication-whatsapp-templates.repository.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationWhatsappTemplateDomain } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';
import type {
  AdminWhatsappTemplateActorContext,
  AdminWhatsappTemplateUpdatePatch,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-types/admin-communication-whatsapp-templates.types.js';

function getPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const rec = err as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof rec.code === 'string') return rec.code;
  return rec.driverError && typeof rec.driverError.code === 'string' ? rec.driverError.code : undefined;
}

function normalizeAuditIpAddress(raw?: string | null): string | null {
  if (!raw) return null;
  const candidate = raw.split(',')[0]?.trim().replace(/^::ffff:/i, '');
  return candidate && isIP(candidate) > 0 ? candidate : null;
}

function toAuditSummary(t: AdminCommunicationWhatsappTemplateDomain): Record<string, unknown> {
  return { id: t.id, templateKey: t.templateKey, title: t.title, category: t.category, icon: t.icon, body: t.body.slice(0, 1000), dispatchMode: t.dispatchMode, triggerEvent: t.triggerEvent, revision: t.revision ?? 0 };
}

@Injectable()
export class AdminCommunicationWhatsappTemplatesService {
  private readonly logger = new Logger(AdminCommunicationWhatsappTemplatesService.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminCommunicationWhatsappTemplatesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !ADMIN_WA_TEMPLATES_UUID_REGEX.test(t)) {
      throw new AdminWhatsappTemplatesValidationException(`Valid ${field} UUID is required`, [{ field, message: `${field} must be a valid UUID` }]);
    }
    return t;
  }

  private assertActor(actor?: AdminWhatsappTemplateActorContext): { actorId: string; actorRole: string; ipAddress: string | null } {
    const actorId = actor?.actorId?.trim().toLowerCase();
    if (!actorId || !ADMIN_WA_TEMPLATES_UUID_REGEX.test(actorId)) {
      throw new AdminWhatsappTemplatesUnauthorizedException('Verified actor identity is required');
    }
    return { actorId, actorRole: actor?.actorRole?.trim() || 'ADMIN', ipAddress: normalizeAuditIpAddress(actor?.ipAddress) };
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new AdminWhatsappTemplatesDatabaseUnavailableException();
    return this.dataSource;
  }

  private validateDto<T extends object>(cls: new () => T, rawInput: unknown, invalidMsg: string): T {
    if (!rawInput || typeof rawInput !== 'object') throw new AdminWhatsappTemplatesValidationException(invalidMsg);
    const dto = plainToInstance(cls, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) {
      throw new AdminWhatsappTemplatesValidationException(
        'Validation failed',
        errors.map((e) => ({ field: e.property, message: Object.values(e.constraints ?? {})[0] ?? 'Invalid value' })),
      );
    }
    return dto;
  }

  private rethrowMappedError(err: unknown): never {
    if (err instanceof HttpException) throw err;
    const code = getPgErrorCode(err);
    const errName = err && typeof err === 'object' && 'name' in err && typeof err.name === 'string' && err.name
      ? err.name
      : 'UnknownError';
    this.logger.warn(`WA_TEMPLATES_DB_ERROR name=${errName} pgCode=${code ?? 'none'}`);
    if (code === '23505') throw new AdminWhatsappTemplatesConflictException('Template key already exists for this library');
    if (code === '22P02' || code === '22001' || code === '22003' || code === '23503') {
      throw new AdminWhatsappTemplatesValidationException('Invalid input value for WhatsApp template');
    }
    throw new AdminWhatsappTemplatesTransactionFailedException();
  }

  private async writeAuditAndOutbox(
    manager: EntityManager,
    params: {
      libraryId: string;
      actorId: string;
      actorRole: string;
      operation: string;
      resourceId: string;
      requestId: string;
      oldValue: Record<string, unknown> | null;
      newValue: Record<string, unknown> | null;
      detail?: string | null;
      ipAddress?: string | null;
    },
  ): Promise<void> {
    await this.repository.recordAuditLog(manager, params);
    await this.repository.recordOutboxEvent(manager, {
      eventType: params.operation,
      aggregateId: params.resourceId,
      payload: {
        eventName: params.operation,
        eventVersion: ADMIN_WA_TEMPLATES_EVENT_SCHEMA_VERSION,
        schemaVersion: ADMIN_WA_TEMPLATES_EVENT_SCHEMA_VERSION,
        tenantScope: { libraryId: params.libraryId },
        aggregateId: params.resourceId,
        correlationId: params.requestId,
        occurredAt: new Date().toISOString(),
        libraryId: params.libraryId,
        actorId: params.actorId,
        requestId: params.requestId,
        templateId: params.resourceId,
        oldValue: params.oldValue,
        newValue: params.newValue,
      },
    });
  }

  async listTemplates(
    libraryId?: string,
    category?: string,
    dispatchMode?: string,
    page?: number,
    limit?: number,
    search?: string,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page: safePage, limit: safeLimit } = parseNumberedPage({
      ...(page !== undefined ? { page } : {}),
      ...(limit !== undefined ? { limit } : {}),
    });
    const ds = this.assertDb();
    try {
      await this.repository.seedStarterTemplatesIfEmpty?.(ds.manager, validLibraryId);
      const { items, total } = await this.repository.listTemplates(
        ds.manager,
        validLibraryId,
        category?.trim() || undefined,
        dispatchMode?.trim() || undefined,
        safePage,
        safeLimit,
        search?.trim() || undefined,
      );
      return { success: true, message: ADMIN_WA_TEMPLATES_MESSAGES.LISTED, data: items, meta: buildPaginationMeta(total, safePage, safeLimit), requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async createTemplate(
    libraryId: string | undefined,
    rawInput: unknown,
    actor?: AdminWhatsappTemplateActorContext,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const verifiedActor = this.assertActor(actor);
    const dto = this.validateDto(AdminCommunicationWhatsappTemplateCreateDto, rawInput, 'Invalid template payload');
    const templateKey = dto.templateKey.trim();
    const title = dto.title.trim();
    const body = dto.body.trim();
    if (!templateKey || !title || !body) throw new AdminWhatsappTemplatesValidationException('templateKey, title, and body cannot be blank');

    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const created = await ds.transaction(async (manager) => {
        const row = await this.repository.createTemplate(manager, {
          libraryId: validLibraryId,
          templateKey,
          title,
          category: dto.category?.trim() || null,
          icon: dto.icon?.trim() || null,
          body,
          triggerEvent: dto.triggerEvent?.trim() || null,
          dispatchMode: dto.dispatchMode ?? ADMIN_WA_TEMPLATES_DEFAULT_DISPATCH_MODE,
        });
        await this.writeAuditAndOutbox(manager, { libraryId: validLibraryId, ...verifiedActor, operation: ADMIN_WA_TEMPLATES_EVENTS.CREATED, resourceId: row.id, requestId, oldValue: null, newValue: toAuditSummary(row), detail: `Created WhatsApp template "${row.title}" (${row.templateKey})` });
        return row;
      });
      return { success: true, message: ADMIN_WA_TEMPLATES_MESSAGES.CREATED, data: created, requestId, statusCode: HttpStatus.CREATED };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async updateTemplate(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
    actor?: AdminWhatsappTemplateActorContext,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const verifiedActor = this.assertActor(actor);
    const dto = this.validateDto(AdminCommunicationWhatsappTemplateUpdateDto, rawInput, 'Invalid template update payload');
    if (dto.title !== undefined && !dto.title.trim()) throw new AdminWhatsappTemplatesValidationException('title cannot be blank');
    if (dto.body !== undefined && !dto.body.trim()) throw new AdminWhatsappTemplatesValidationException('body cannot be blank');

    const patch: AdminWhatsappTemplateUpdatePatch = {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.category !== undefined ? { category: dto.category.trim() || null } : {}),
      ...(dto.icon !== undefined ? { icon: dto.icon.trim() || null } : {}),
      ...(dto.body !== undefined ? { body: dto.body.trim() } : {}),
      ...(dto.triggerEvent !== undefined ? { triggerEvent: dto.triggerEvent.trim() || null } : {}),
      ...(dto.dispatchMode !== undefined ? { dispatchMode: dto.dispatchMode } : {}),
    };
    if (Object.keys(patch).length === 0) throw new AdminWhatsappTemplatesValidationException('At least one field must be provided for update');

    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const updated = await ds.transaction(async (manager) => {
        const existing = await this.repository.findByIdForUpdate(manager, validLibraryId, validId);
        if (!existing) throw new AdminWhatsappTemplatesNotFoundException();
        if (dto.expectedRevision !== undefined && existing.revision !== undefined && existing.revision !== dto.expectedRevision) {
          throw new AdminWhatsappTemplatesConflictException('Template was modified by another user; refresh and try again');
        }
        const row = await this.repository.updateTemplate(manager, validLibraryId, validId, {
          ...patch,
          ...(dto.expectedRevision !== undefined ? { expectedRevision: dto.expectedRevision } : {}),
        });
        await this.writeAuditAndOutbox(manager, { libraryId: validLibraryId, ...verifiedActor, operation: ADMIN_WA_TEMPLATES_EVENTS.UPDATED, resourceId: row.id, requestId, oldValue: toAuditSummary(existing), newValue: toAuditSummary(row), detail: `Updated WhatsApp template "${row.title}" (${row.templateKey}) [${Object.keys(patch).join(', ')}]` });
        return row;
      });
      return { success: true, message: ADMIN_WA_TEMPLATES_MESSAGES.UPDATED, data: updated, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }

  async deleteTemplate(
    libraryId: string | undefined,
    id: string,
    actor?: AdminWhatsappTemplateActorContext,
  ): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const verifiedActor = this.assertActor(actor);
    const ds = this.assertDb();
    const requestId = randomUUID();
    try {
      const deleted = await ds.transaction(async (manager) => {
        const existing = await this.repository.findByIdForUpdate(manager, validLibraryId, validId);
        if (!existing) throw new AdminWhatsappTemplatesNotFoundException();
        const result = await this.repository.softDeleteTemplate(manager, validLibraryId, validId);
        await this.writeAuditAndOutbox(manager, { libraryId: validLibraryId, ...verifiedActor, operation: ADMIN_WA_TEMPLATES_EVENTS.DELETED, resourceId: result.id, requestId, oldValue: toAuditSummary(existing), newValue: null, detail: `Deleted WhatsApp template "${existing.title}" (${existing.templateKey})` });
        return result;
      });
      return { success: true, message: ADMIN_WA_TEMPLATES_MESSAGES.DELETED, data: deleted, requestId, statusCode: HttpStatus.OK };
    } catch (err) {
      this.rethrowMappedError(err);
    }
  }
}
