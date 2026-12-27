// RESPONSIBILITY: Thin command controller for WhatsApp template updates & test dispatches with WRITE rate tier and idempotency (Rule 48, 103).
// FLOW: HTTP command -> ManagerCommunicationWhatsappTemplatesCommandController -> ManagerCommunicationWhatsappTemplatesService -> ApiResponse envelope

import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  SetMetadata,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { MANAGER_WHATSAPP_TEMPLATES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';
import {
  ResetManagerWhatsappTemplateDto,
  SendTestManagerWhatsappTemplateDto,
  UpdateManagerWhatsappTemplateDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-dto/manager-communication-whatsapp-templates.dto.js';
import { ManagerCommunicationWhatsappTemplatesService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-services/manager-communication-whatsapp-templates.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerWhatsappTemplateDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';
import type {
  ManagerWhatsappTemplatesActorContext,
  ManagerWhatsappTemplateTestResult,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-types/manager-communication-whatsapp-templates.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerWhatsappTemplatesActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Communication - WhatsApp Templates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:communication-whatsapp-templates')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/whatsapp-templates')
export class ManagerCommunicationWhatsappTemplatesCommandController {
  constructor(private readonly service: ManagerCommunicationWhatsappTemplatesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @Roles(ManagerRole.ADMIN, ManagerRole.LIBRARY_OWNER, ManagerRole.OWNER)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_TEMPLATES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update a library-wide WhatsApp message template (Admin/Owner only)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Updated WhatsApp template envelope' })
  updateTemplate(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateManagerWhatsappTemplateDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerWhatsappTemplateDomain>> {
    return this.service.updateTemplate(libraryId, id, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Roles(ManagerRole.ADMIN, ManagerRole.LIBRARY_OWNER, ManagerRole.OWNER)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/reset-default')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_TEMPLATES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Reset a library-wide WhatsApp message template to canonical default (Admin/Owner only)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Reset WhatsApp template envelope' })
  resetTemplateToDefault(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ResetManagerWhatsappTemplateDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerWhatsappTemplateDomain>> {
    return this.service.resetTemplateToDefault(libraryId, id, dto.expectedRevision, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN, ManagerRole.LIBRARY_OWNER, ManagerRole.OWNER)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/test')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_TEMPLATES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Dispatch and log a test WhatsApp message using this template' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Test message queued envelope' })
  sendTestMessage(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SendTestManagerWhatsappTemplateDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerWhatsappTemplateTestResult>> {
    return this.service.sendTestMessage(libraryId, id, dto, extractVerifiedActor(req));
  }
}
