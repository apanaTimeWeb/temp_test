// RESPONSIBILITY: Service orchestrating tenant-scoped WhatsApp templates listing, previews, updates, and test dispatches.
// FLOW: controllers -> ManagerCommunicationWhatsappTemplatesService -> DataSource | read/write repositories

import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_WHATSAPP_TEMPLATES_LIMITS,
  MANAGER_WHATSAPP_TEMPLATES_MESSAGES,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';
import { ManagerCommunicationWhatsappTemplatesReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates-read.repository.js';
import { ManagerCommunicationWhatsappTemplatesRepository } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates.repository.js';
import { ManagerCommunicationWhatsappTemplatesValidationException } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-exceptions/manager-communication-whatsapp-templates.exceptions.js';
import {
  assertNonBlankTplText,
  assertTplDb,
  assertTplUuid,
  assertValidIndianPhone,
  resolveScopedTplBranch,
  resolveTplRequestId,
  runTplOp,
  sanitizeOptionalTplText,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-services/manager-communication-whatsapp-templates-guard.helper.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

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
import type {
  ManagerWhatsappTemplatesActorContext,
  ManagerWhatsappTemplateTestResult,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-types/manager-communication-whatsapp-templates.types.js';

@Injectable()
export class ManagerCommunicationWhatsappTemplatesService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    private readonly repository: ManagerCommunicationWhatsappTemplatesRepository,
    private readonly readRepository: ManagerCommunicationWhatsappTemplatesReadRepository,
  ) {}

  async listTemplates(
    libraryId: string | undefined,
    query: ManagerWhatsappTemplatesQueryDto,
    actor: ManagerWhatsappTemplatesActorContext = {},
  ): Promise<ApiSuccess<ManagerWhatsappTemplateDomain[]>> {
    const validLibraryId = assertTplUuid(libraryId, 'libraryId');
    const ds = assertTplDb(this.dataSource);

    return runTplOp(async () => {
      const res = await this.readRepository.listTemplates(ds.manager, validLibraryId, {
        category: sanitizeOptionalTplText(query.category, MANAGER_WHATSAPP_TEMPLATES_LIMITS.CATEGORY_MAX),
        search: sanitizeOptionalTplText(query.search, MANAGER_WHATSAPP_TEMPLATES_LIMITS.SEARCH_MAX),
        page: query.page,
        limit: query.limit,
      });
      return {
        success: true,
        message: MANAGER_WHATSAPP_TEMPLATES_MESSAGES.LISTED,
        data: res.items,
        meta: buildPaginationMeta(res.total, res.page, res.limit),
        requestId: resolveTplRequestId(actor),
        statusCode: HttpStatus.OK,
      };
    });
  }

  async previewTemplate(
    libraryId: string | undefined,
    id: string,
    query: ManagerWhatsappTemplatePreviewQueryDto,
    actor: ManagerWhatsappTemplatesActorContext = {},
  ): Promise<ApiSuccess<ManagerWhatsappTemplatePreviewDomain>> {
    const validLibraryId = assertTplUuid(libraryId, 'libraryId');
    const validId = assertTplUuid(id, 'id');
    const ds = assertTplDb(this.dataSource);

    return runTplOp(async () => ({
      success: true,
      message: MANAGER_WHATSAPP_TEMPLATES_MESSAGES.PREVIEWED,
      data: await this.readRepository.previewTemplate(ds.manager, validLibraryId, validId, {
        studentName: sanitizeOptionalTplText(query.studentName, MANAGER_WHATSAPP_TEMPLATES_LIMITS.STUDENT_NAME_MAX),
        amount: sanitizeOptionalTplText(query.amount, MANAGER_WHATSAPP_TEMPLATES_LIMITS.AMOUNT_MAX),
        dueDate: sanitizeOptionalTplText(query.dueDate, 64),
        planName: sanitizeOptionalTplText(query.planName, MANAGER_WHATSAPP_TEMPLATES_LIMITS.TITLE_MAX),
        libraryName: sanitizeOptionalTplText(query.libraryName, MANAGER_WHATSAPP_TEMPLATES_LIMITS.TITLE_MAX),
        seat: sanitizeOptionalTplText(query.seat, 64),
        phone: sanitizeOptionalTplText(query.phone, 32),
      }),
      requestId: resolveTplRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }

  async updateTemplate(
    libraryId: string | undefined,
    id: string,
    dto: UpdateManagerWhatsappTemplateDto,
    actor: ManagerWhatsappTemplatesActorContext = {},
  ): Promise<ApiSuccess<ManagerWhatsappTemplateDomain>> {
    const validLibraryId = assertTplUuid(libraryId, 'libraryId');
    const validId = assertTplUuid(id, 'id');
    const body = assertNonBlankTplText(dto.body, 'body', MANAGER_WHATSAPP_TEMPLATES_LIMITS.BODY_MAX);
    const title = sanitizeOptionalTplText(dto.title, MANAGER_WHATSAPP_TEMPLATES_LIMITS.TITLE_MAX);
    if (!Number.isInteger(dto.expectedRevision) || dto.expectedRevision < 0) {
      throw new ManagerCommunicationWhatsappTemplatesValidationException('expectedRevision non-negative integer is required');
    }
    const ds = assertTplDb(this.dataSource);

    return runTplOp(async () => ({
      success: true,
      message: MANAGER_WHATSAPP_TEMPLATES_MESSAGES.UPDATED,
      data: await ds.transaction((em) =>
        this.repository.updateTemplate(
          em,
          validLibraryId,
          validId,
          { body, title, dispatchMode: dto.dispatchMode, expectedRevision: dto.expectedRevision },
          actor,
        ),
      ),
      requestId: resolveTplRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }

  async resetTemplateToDefault(
    libraryId: string | undefined,
    id: string,
    expectedRevision: number,
    actor: ManagerWhatsappTemplatesActorContext = {},
  ): Promise<ApiSuccess<ManagerWhatsappTemplateDomain>> {
    const validLibraryId = assertTplUuid(libraryId, 'libraryId');
    const validId = assertTplUuid(id, 'id');
    if (!Number.isInteger(expectedRevision) || expectedRevision < 0) {
      throw new ManagerCommunicationWhatsappTemplatesValidationException('expectedRevision non-negative integer is required');
    }
    const ds = assertTplDb(this.dataSource);

    return runTplOp(async () => ({
      success: true,
      message: MANAGER_WHATSAPP_TEMPLATES_MESSAGES.RESET,
      data: await ds.transaction((em) => this.repository.resetTemplateToDefault(em, validLibraryId, validId, expectedRevision, actor)),
      requestId: resolveTplRequestId(actor),
      statusCode: HttpStatus.OK,
    }));
  }

  async sendTestMessage(
    libraryId: string | undefined,
    id: string,
    dto: SendTestManagerWhatsappTemplateDto,
    actor: ManagerWhatsappTemplatesActorContext = {},
  ): Promise<ApiSuccess<ManagerWhatsappTemplateTestResult>> {
    const validLibraryId = assertTplUuid(libraryId, 'libraryId');
    const validId = assertTplUuid(id, 'id');
    const phone = assertValidIndianPhone(dto.phone);
    const scopedBranchId = resolveScopedTplBranch(dto.branchId, actor);
    const ds = assertTplDb(this.dataSource);

    return runTplOp(async () => {
      const data = await ds.transaction(async (em) => {
        const resolvedBranchId = await this.readRepository.resolveBranchId(em, validLibraryId, scopedBranchId);
        return this.repository.sendTestMessage(em, validLibraryId, validId, { branchId: resolvedBranchId, phone }, actor);
      });
      return {
        success: true,
        message: MANAGER_WHATSAPP_TEMPLATES_MESSAGES.TEST_QUEUED,
        data,
        requestId: resolveTplRequestId(actor),
        statusCode: HttpStatus.CREATED,
      };
    });
  }
}
