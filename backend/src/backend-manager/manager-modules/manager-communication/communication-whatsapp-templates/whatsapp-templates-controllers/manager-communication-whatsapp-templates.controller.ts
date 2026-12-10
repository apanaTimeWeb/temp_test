// RESPONSIBILITY: Query controller for manager WhatsApp templates (Rule 48).
// FLOW: HTTP request -> ManagerCommunicationWhatsappTemplatesQueryController -> ManagerCommunicationWhatsappTemplatesService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerCommunicationWhatsappTemplatesListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-mappers/manager-communication-whatsapp-templates-rag.mapper.js';
import { MANAGER_WHATSAPP_TEMPLATES_RATE_TIER } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';
import {
  ManagerWhatsappTemplatePreviewQueryDto,
  ManagerWhatsappTemplatesQueryDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-dto/manager-communication-whatsapp-templates.dto.js';
import { ManagerCommunicationWhatsappTemplatesService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-services/manager-communication-whatsapp-templates.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerWhatsappTemplateDomain,
  ManagerWhatsappTemplatePreviewDomain,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';

@ApiTags('Manager Communication - WhatsApp Templates')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/whatsapp-templates')
export class ManagerCommunicationWhatsappTemplatesQueryController {
  constructor(private readonly service: ManagerCommunicationWhatsappTemplatesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'List WhatsApp message templates configured for branch' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listTemplates(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerWhatsappTemplatesQueryDto,
  ): Promise<ApiSuccess<ManagerWhatsappTemplateDomain[]>> {
    return this.service.listTemplates(libraryId, query);
  }

  @Get(':id/preview')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'Render a WhatsApp template preview with sample or custom variables' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  previewTemplate(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Query() query: ManagerWhatsappTemplatePreviewQueryDto,
  ): Promise<ApiSuccess<ManagerWhatsappTemplatePreviewDomain>> {
    return this.service.previewTemplate(libraryId, id, query);
  }
}
