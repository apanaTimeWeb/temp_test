// RESPONSIBILITY: Thin query controller for WhatsApp templates with verified actor context and RAG envelope projection (Rule 48, 117).
// FLOW: HTTP GET -> ManagerCommunicationWhatsappTemplatesQueryController -> ManagerCommunicationWhatsappTemplatesService -> ApiResponse envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { MANAGER_WHATSAPP_TEMPLATES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-constants/manager-communication-whatsapp-templates.constants.js';
import {
  ManagerWhatsappTemplatePreviewQueryDto,
  ManagerWhatsappTemplatesQueryDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-dto/manager-communication-whatsapp-templates.dto.js';
import { mapManagerCommunicationWhatsappTemplatesListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-mappers/manager-communication-whatsapp-templates-rag.mapper.js';
import { ManagerCommunicationWhatsappTemplatesService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-services/manager-communication-whatsapp-templates.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerWhatsappTemplateDomain,
  ManagerWhatsappTemplatePreviewDomain,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-domain/manager-communication-whatsapp-templates.domain.js';
import type { ManagerWhatsappTemplatesActorContext } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-types/manager-communication-whatsapp-templates.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractActor(req: AuthenticatedRequest): ManagerWhatsappTemplatesActorContext {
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
export class ManagerCommunicationWhatsappTemplatesQueryController {
  constructor(private readonly service: ManagerCommunicationWhatsappTemplatesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_TEMPLATES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List WhatsApp message templates configured for library' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated WhatsApp templates envelope' })
  async listTemplates(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerWhatsappTemplatesQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerWhatsappTemplateDomain[]> | unknown> {
    const res = await this.service.listTemplates(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerCommunicationWhatsappTemplatesListToRag(res) : res;
  }

  @Get(':id/preview')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_TEMPLATES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Render a WhatsApp template preview with sample or custom variables' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Template preview envelope' })
  async previewTemplate(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: ManagerWhatsappTemplatePreviewQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerWhatsappTemplatePreviewDomain> | unknown> {
    const res = await this.service.previewTemplate(libraryId, id, query, extractActor(req));
    return query.format === 'rag' ? mapManagerCommunicationWhatsappTemplatesListToRag(res) : res;
  }
}
