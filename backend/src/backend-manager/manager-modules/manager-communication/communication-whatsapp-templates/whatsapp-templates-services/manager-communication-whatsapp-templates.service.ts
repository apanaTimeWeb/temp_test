// RESPONSIBILITY: Service orchestrating manager WhatsApp template listing and preview rendering.
// FLOW: ManagerCommunicationWhatsappTemplatesQueryController -> ManagerCommunicationWhatsappTemplatesService -> DataSource | ManagerCommunicationWhatsappTemplatesRepository

import { randomUUID } from 'node:crypto';

import { HttpException, HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  ManagerCommunicationWhatsappTemplatesDatabaseUnavailableException,
  ManagerCommunicationWhatsappTemplatesTransactionFailedException,
  ManagerCommunicationWhatsappTemplatesValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/manager-communication-whatsapp-templates.exceptions.js';
import { ManagerCommunicationWhatsappTemplatesRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates.repository.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerWhatsappTemplateDomain,
  ManagerWhatsappTemplatePreviewDomain,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';
import type {
  ManagerWhatsappTemplatePreviewQueryDto,
  ManagerWhatsappTemplatesQueryDto,
  SendTestManagerWhatsappTemplateDto,
  UpdateManagerWhatsappTemplateDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-dto/manager-communication-whatsapp-templates.dto.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * manager-communication-whatsapp-templates.service implementation.
 */
@Injectable()
export class ManagerCommunicationWhatsappTemplatesService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerCommunicationWhatsappTemplatesRepository,
  ) {}

  private assertUuid(val: string | undefined, field: string): string {
    const trimmed = val?.trim().toLowerCase();
    if (!trimmed || !UUID_RE.test(trimmed)) {
      throw new ManagerCommunicationWhatsappTemplatesValidationException(`Valid ${field} UUID is required`);
    }
    return trimmed;
  }

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerCommunicationWhatsappTemplatesDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  async listTemplates(
    libraryId: string | undefined,
    query: ManagerWhatsappTemplatesQueryDto,
  ): Promise<ApiSuccess<ManagerWhatsappTemplateDomain[]>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const ds = this.assertDb();

    try {
      const data = await this.repository.listTemplates(ds.manager, validLibraryId, query);
      return {
        success: true,
        message: 'MANAGER.WHATSAPP_TEMPLATES_LISTED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationWhatsappTemplatesTransactionFailedException();
    }
  }

  async previewTemplate(
    libraryId: string | undefined,
    id: string,
    query: ManagerWhatsappTemplatePreviewQueryDto,
  ): Promise<ApiSuccess<ManagerWhatsappTemplatePreviewDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await this.repository.previewTemplate(ds.manager, validLibraryId, validId, query);
      return {
        success: true,
        message: 'MANAGER.WHATSAPP_TEMPLATE_PREVIEWED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationWhatsappTemplatesTransactionFailedException();
    }
  }

  async updateTemplate(
    libraryId: string | undefined,
    id: string,
    dto: UpdateManagerWhatsappTemplateDto,
  ): Promise<ApiSuccess<ManagerWhatsappTemplateDomain>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) => this.repository.updateTemplate(em, validLibraryId, validId, dto));
      return {
        success: true,
        message: 'MANAGER.WHATSAPP_TEMPLATE_UPDATED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationWhatsappTemplatesTransactionFailedException();
    }
  }

  async sendTestMessage(
    libraryId: string | undefined,
    id: string,
    dto: SendTestManagerWhatsappTemplateDto,
  ): Promise<ApiSuccess<{ logId: string; templateId: string; phone: string; message: string; status: string }>> {
    const validLibraryId = this.assertUuid(libraryId, 'libraryId');
    const validId = this.assertUuid(id, 'id');
    const validBranchId = dto.branchId?.trim() ? this.assertUuid(dto.branchId, 'branchId') : undefined;
    const ds = this.assertDb();

    try {
      const data = await ds.transaction((em) =>
        this.repository.sendTestMessage(em, validLibraryId, validId, { ...dto, branchId: validBranchId }),
      );
      return {
        success: true,
        message: 'MANAGER.WHATSAPP_TEST_QUEUED',
        data,
        requestId: randomUUID(),
        statusCode: HttpStatus.CREATED,
      };
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new ManagerCommunicationWhatsappTemplatesTransactionFailedException();
    }
  }
}
