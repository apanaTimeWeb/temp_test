// RESPONSIBILITY: Service orchestrating WhatsApp message templates CRUD.
// FLOW: AdminCommunicationWhatsappTemplatesCommandController | AdminCommunicationWhatsappTemplatesQueryController -> AdminCommunicationWhatsappTemplatesService -> DataSource | AdminCommunicationWhatsappTemplatesRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { buildPaginationMeta, parseNumberedPage } from '@/core/utils/pagination.utils.js';

import {
  AdminCommunicationWhatsappTemplateCreateDto,
  AdminCommunicationWhatsappTemplateUpdateDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-dto/admin-communication-whatsapp-templates.dto.js';
import {
  AdminWhatsappTemplatesDatabaseUnavailableException,
  AdminWhatsappTemplatesTransactionFailedException,
  AdminWhatsappTemplatesValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/admin-communication-whatsapp-templates.exceptions.js';
import { AdminCommunicationWhatsappTemplatesRepository } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-repositories/admin-communication-whatsapp-templates.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationWhatsappTemplateDomain } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * admin-communication-whatsapp-templates.service implementation.
 */
@Injectable()
export class AdminCommunicationWhatsappTemplatesService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: AdminCommunicationWhatsappTemplatesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const t = val?.trim().toLowerCase();
    if (!t || !UUID_RE.test(t)) throw new AdminWhatsappTemplatesValidationException(`Valid ${field} UUID is required`);
    return t;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new AdminWhatsappTemplatesDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * @description Executes listTemplates operation.
   * @returns Promise resolving to the operation result.
   */
  async listTemplates(
    libraryId?: string,
    category?: string,
    dispatchMode?: string,
    page?: number,
    limit?: number,
    search?: string,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const { page: safePage, limit: safeLimit } = parseNumberedPage({ ...(page !== undefined ? { page } : {}), ...(limit !== undefined ? { limit } : {}) });
    const ds = this.assertDb();
    try {
      const { items, total } = await this.repository.listTemplates(
        ds.manager,
        validLibraryId,
        category?.trim() || undefined,
        dispatchMode?.trim() || undefined,
        safePage,
        safeLimit,
        search?.trim() || undefined,
      );
      return {
        success: true,
        message: 'ADMIN.WA_TEMPLATES_LISTED',
        data: items,
        meta: buildPaginationMeta(total, safePage, safeLimit),
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminWhatsappTemplatesTransactionFailedException();
    }
  }

  /**
   * @description Executes createTemplate operation.
   * @returns Promise resolving to the operation result.
   */
  async createTemplate(libraryId: string | undefined, rawInput: unknown): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminWhatsappTemplatesValidationException('Invalid template payload');
    }
    const dto = plainToInstance(AdminCommunicationWhatsappTemplateCreateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminWhatsappTemplatesValidationException('Validation failed');

    const templateKey = dto.templateKey.trim();
    const title = dto.title.trim();
    const body = dto.body.trim();
    if (!templateKey || !title || !body) {
      throw new AdminWhatsappTemplatesValidationException('templateKey, title, and body cannot be blank');
    }

    const ds = this.assertDb();
    try {
      const created = await ds.transaction(async (manager) =>
        this.repository.createTemplate(manager, {
          libraryId: validLibraryId,
          templateKey,
          title,
          category: dto.category?.trim() ?? null,
          icon: dto.icon?.trim() ?? null,
          body,
          triggerEvent: dto.triggerEvent?.trim() ?? null,
          dispatchMode: dto.dispatchMode ?? 'AUTO_API_SINGLE',
        }),
      );
      return { success: true, message: 'ADMIN.WA_TEMPLATE_CREATED', data: created, requestId: randomUUID(), statusCode: HttpStatus.CREATED };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminWhatsappTemplatesTransactionFailedException();
    }
  }

  async updateTemplate(
    libraryId: string | undefined,
    id: string,
    rawInput: unknown,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    if (!rawInput || typeof rawInput !== 'object') {
      throw new AdminWhatsappTemplatesValidationException('Invalid template update payload');
    }
    const dto = plainToInstance(AdminCommunicationWhatsappTemplateUpdateDto, rawInput);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });
    if (errors.length > 0) throw new AdminWhatsappTemplatesValidationException('Validation failed');
    if (dto.body !== undefined && !dto.body.trim()) {
      throw new AdminWhatsappTemplatesValidationException('body cannot be blank');
    }

    const ds = this.assertDb();
    try {
      const updated = await this.repository.updateTemplate(ds.manager, validLibraryId, validId, {
        title: dto.title?.trim(),
        category: dto.category?.trim(),
        icon: dto.icon?.trim(),
        body: dto.body?.trim(),
        triggerEvent: dto.triggerEvent?.trim(),
        dispatchMode: dto.dispatchMode,
      });
      return { success: true, message: 'ADMIN.WA_TEMPLATE_UPDATED', data: updated, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminWhatsappTemplatesTransactionFailedException();
    }
  }

  async deleteTemplate(libraryId: string | undefined, id: string): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();
    try {
      const deleted = await this.repository.softDeleteTemplate(ds.manager, validLibraryId, validId);
      return { success: true, message: 'ADMIN.WA_TEMPLATE_DELETED', data: deleted, requestId: randomUUID(), statusCode: HttpStatus.OK };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new AdminWhatsappTemplatesTransactionFailedException();
    }
  }
}
