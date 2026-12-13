// RESPONSIBILITY: Query & command controllers for WhatsApp message templates (Rule 48).
// FLOW: HTTP request -> AdminCommunicationWhatsappTemplatesQueryController -> AdminCommunicationWhatsappTemplatesService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminCommunicationWhatsappTemplatesListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-mappers/admin-communication-whatsapp-templates-rag.mapper.js';
import { ADMIN_WA_TEMPLATES_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.js';
import { AdminCommunicationWhatsappTemplatesListQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-dto/admin-communication-whatsapp-templates.dto.js';
import { AdminCommunicationWhatsappTemplatesService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-services/admin-communication-whatsapp-templates.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationWhatsappTemplateDomain } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';

@ApiTags('Admin Communication - WhatsApp Templates')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/communication/whatsapp/templates')
export class AdminCommunicationWhatsappTemplatesQueryController {
  constructor(private readonly service: AdminCommunicationWhatsappTemplatesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_WA_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'List customizable WhatsApp templates' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'dispatchMode', required: false })
  @ApiQuery({ name: 'format', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  async listTemplates(
    @AdminTenantId() libraryId?: string,
    @Query() query: AdminCommunicationWhatsappTemplatesListQueryDto = new AdminCommunicationWhatsappTemplatesListQueryDto(),
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain[]> | unknown> {
    const res = await this.service.listTemplates(
      libraryId,
      query.category,
      query.dispatchMode,
      query.page,
      query.limit,
      query.search,
    );
    if (query.format === 'rag') {
      return mapAdminCommunicationWhatsappTemplatesListToRag(res.data);
    }
    return res;
  }
}
