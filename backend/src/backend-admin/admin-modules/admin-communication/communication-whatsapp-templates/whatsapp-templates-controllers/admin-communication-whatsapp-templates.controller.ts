// RESPONSIBILITY: Query & command controllers for WhatsApp message templates (Rule 48).
import { Body, Controller, Delete, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_WA_TEMPLATES_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.js';
import type { AdminCommunicationWhatsappTemplateDomain } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';
import {
  AdminCommunicationWhatsappTemplateCreateDto,
  AdminCommunicationWhatsappTemplateUpdateDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-dto/admin-communication-whatsapp-templates.dto.js';
import { AdminCommunicationWhatsappTemplatesService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-services/admin-communication-whatsapp-templates.service.js';

@ApiTags('Admin Communication - WhatsApp Templates')
@Controller('api/v1/admin/communication/whatsapp/templates')
export class AdminCommunicationWhatsappTemplatesQueryController {
  constructor(private readonly service: AdminCommunicationWhatsappTemplatesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_WA_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'List customizable WhatsApp templates' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listTemplates(
    @Headers('x-library-id') gymId?: string,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain[]>> {
    return this.service.listTemplates(gymId);
  }
}

@ApiTags('Admin Communication - WhatsApp Templates')
@Controller('api/v1/admin/communication/whatsapp/templates')
export class AdminCommunicationWhatsappTemplatesCommandController {
  constructor(private readonly service: AdminCommunicationWhatsappTemplatesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_WA_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'Create a customizable WhatsApp template' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createTemplate(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminCommunicationWhatsappTemplateCreateDto,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain>> {
    return this.service.createTemplate(gymId, body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_WA_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'Update a WhatsApp template body or dispatch mode' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateTemplate(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminCommunicationWhatsappTemplateUpdateDto,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain>> {
    return this.service.updateTemplate(gymId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_WA_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a WhatsApp template' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteTemplate(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteTemplate(gymId, id);
  }
}
