// RESPONSIBILITY: Query & command controllers for WhatsApp message templates (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapAdminCommunicationWhatsappTemplatesListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-mappers/admin-communication-whatsapp-templates-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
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
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/communication/whatsapp/templates')
export class AdminCommunicationWhatsappTemplatesQueryController {
  constructor(private readonly service: AdminCommunicationWhatsappTemplatesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_WA_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'List customizable WhatsApp templates' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listTemplates(
    @AdminTenantId() gymId?: string,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain[]>> {
    return this.service.listTemplates(gymId);
  }
}

@ApiTags('Admin Communication - WhatsApp Templates')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/communication/whatsapp/templates')
export class AdminCommunicationWhatsappTemplatesCommandController {
  constructor(private readonly service: AdminCommunicationWhatsappTemplatesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_WA_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'Create a customizable WhatsApp template' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createTemplate(
    @AdminTenantId() gymId: string | undefined,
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
    @AdminTenantId() gymId: string | undefined,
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
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteTemplate(gymId, id);
  }
}
