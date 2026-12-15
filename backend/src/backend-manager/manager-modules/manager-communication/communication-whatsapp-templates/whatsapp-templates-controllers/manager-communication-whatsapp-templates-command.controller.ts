// RESPONSIBILITY: Command controller for manager WhatsApp template updates & test dispatches (Rule 48).
// FLOW: HTTP request -> ManagerCommunicationWhatsappTemplatesCommandController -> ManagerCommunicationWhatsappTemplatesService -> response envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_WHATSAPP_TEMPLATES_RATE_TIER } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';
import {
  SendTestManagerWhatsappTemplateDto,
  UpdateManagerWhatsappTemplateDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-dto/manager-communication-whatsapp-templates.dto.js';
import { ManagerCommunicationWhatsappTemplatesService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-services/manager-communication-whatsapp-templates.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerWhatsappTemplateDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';

@ApiTags('Manager Communication - WhatsApp Templates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/whatsapp-templates')
export class ManagerCommunicationWhatsappTemplatesCommandController {
  constructor(private readonly service: ManagerCommunicationWhatsappTemplatesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'Update a WhatsApp message template body and settings' })
  updateTemplate(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateManagerWhatsappTemplateDto,
  ): Promise<ApiSuccess<ManagerWhatsappTemplateDomain>> {
    return this.service.updateTemplate(libraryId, id, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/test')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'Dispatch and log a test WhatsApp message using this template' })
  sendTestMessage(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: SendTestManagerWhatsappTemplateDto,
  ): Promise<ApiSuccess<{ logId: string; templateId: string; phone: string; message: string; status: string }>> {
    return this.service.sendTestMessage(libraryId, id, dto);
  }
}
