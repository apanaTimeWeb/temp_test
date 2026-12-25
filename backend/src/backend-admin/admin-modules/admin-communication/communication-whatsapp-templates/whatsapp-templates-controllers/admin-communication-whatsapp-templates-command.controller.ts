// RESPONSIBILITY: Thin command controller for WhatsApp message templates with verified actor context and idempotency.
// FLOW: HTTP request -> AdminCommunicationWhatsappTemplatesCommandController -> service -> ApiSuccess

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import {
  AdminTenantId,
  AdminTenantScope,
  type AdminTenantContext,
} from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_WA_TEMPLATES_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-constants/admin-communication-whatsapp-templates.constants.js';
import {
  AdminCommunicationWhatsappTemplateCreateDto,
  AdminCommunicationWhatsappTemplateUpdateDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-dto/admin-communication-whatsapp-templates.dto.js';
import { AdminCommunicationWhatsappTemplatesService } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-services/admin-communication-whatsapp-templates.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationWhatsappTemplateDomain } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-domain/admin-communication-whatsapp-templates.domain.js';

interface WhatsappTemplateHttpRequest {
  readonly ip?: string;
  readonly headers?: Record<string, string | string[] | undefined>;
  readonly socket?: { readonly remoteAddress?: string };
}

function extractClientIp(req?: WhatsappTemplateHttpRequest): string | null {
  const fwd = req?.headers?.['x-forwarded-for'];
  const raw = typeof fwd === 'string' ? fwd : Array.isArray(fwd) ? fwd[0] : (req?.ip ?? req?.socket?.remoteAddress ?? null);
  return raw ?? null;
}

@ApiTags('Admin Communication - WhatsApp Templates')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:communication-whatsapp-templates')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/communication/whatsapp/templates')
export class AdminCommunicationWhatsappTemplatesCommandController {
  constructor(private readonly service: AdminCommunicationWhatsappTemplatesService) {}

  @Post()
  @UseInterceptors(IdempotencyInterceptor)
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_WA_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'Create a customizable WhatsApp template' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'WhatsApp template created' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Template key already exists for this library' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  createTemplate(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminCommunicationWhatsappTemplateCreateDto,
    @Req() req?: WhatsappTemplateHttpRequest,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain>> {
    return this.service.createTemplate(libraryId, body, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
      ipAddress: extractClientIp(req),
    });
  }

  @Patch(':id')
  @UseInterceptors(IdempotencyInterceptor)
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_WA_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'Update a WhatsApp template body or dispatch mode' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'WhatsApp template updated' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Template not found' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  updateTemplate(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminCommunicationWhatsappTemplateUpdateDto,
    @Req() req?: WhatsappTemplateHttpRequest,
  ): Promise<ApiSuccess<AdminCommunicationWhatsappTemplateDomain>> {
    return this.service.updateTemplate(libraryId, id, body, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
      ipAddress: extractClientIp(req),
    });
  }

  @Delete(':id')
  @UseInterceptors(IdempotencyInterceptor)
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_WA_TEMPLATES_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete a WhatsApp template' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'WhatsApp template soft-deleted' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Template not found' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  deleteTemplate(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req?: WhatsappTemplateHttpRequest,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteTemplate(libraryId, id, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
      ipAddress: extractClientIp(req),
    });
  }
}
