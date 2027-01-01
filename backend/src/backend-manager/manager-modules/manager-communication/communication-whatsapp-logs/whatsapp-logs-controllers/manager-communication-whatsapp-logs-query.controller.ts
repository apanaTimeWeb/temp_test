// RESPONSIBILITY: Thin query controller for WhatsApp delivery logs with verified actor context and RAG envelope projection (Rule 48, 117).
// FLOW: HTTP GET -> ManagerCommunicationWhatsappLogsQueryController -> ManagerCommunicationWhatsappLogsService -> ApiResponse envelope

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { RequirePlanCapability } from '@/core/feature-governance/core-require-plan-capability.decorator.js';
import { MANAGER_WHATSAPP_LOGS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';
import { ManagerWhatsappLogsQueryDto } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-dto/manager-communication-whatsapp-logs.dto.js';
import { mapManagerCommunicationWhatsappLogsListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-mappers/manager-communication-whatsapp-logs-rag.mapper.js';
import { ManagerCommunicationWhatsappLogsService } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-services/manager-communication-whatsapp-logs.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerWhatsappLogDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.js';
import type {
  ManagerWhatsappLogsActorContext,
  ManagerWhatsappLogsCsvResult,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-types/manager-communication-whatsapp-logs.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractActor(req: AuthenticatedRequest): ManagerWhatsappLogsActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Communication - WhatsApp Logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:communication-whatsapp-logs')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/whatsapp-logs')
export class ManagerCommunicationWhatsappLogsQueryController {
  constructor(private readonly service: ManagerCommunicationWhatsappLogsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_LOGS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List WhatsApp delivery logs for branch' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated WhatsApp logs envelope' })
  async listLogs(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerWhatsappLogsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerWhatsappLogDomain[]> | unknown> {
    const res = await this.service.listLogs(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerCommunicationWhatsappLogsListToRag(res) : res;
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_WHATSAPP_LOGS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export WhatsApp delivery logs as formula-safe CSV' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'CSV export payload envelope' })
  async exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerWhatsappLogsQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerWhatsappLogsCsvResult> | unknown> {
    const res = await this.service.exportCsv(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerCommunicationWhatsappLogsListToRag(res) : res;
  }
}
