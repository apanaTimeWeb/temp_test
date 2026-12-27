// RESPONSIBILITY: Query controller for manager member complaints (Rules 9, 12, 48, 83, 116, 117).
// FLOW: HTTP GET -> ManagerCommunicationComplaintsQueryController -> Service -> ApiSuccess | RAG projection

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_COMPLAINTS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';
import {
  ManagerComplaintKpisQueryDto,
  ManagerComplaintMemberOptionsQueryDto,
  ManagerComplaintsQueryDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-dto/manager-communication-complaints.dto.js';
import { mapManagerCommunicationComplaintsListToRag } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-mappers/manager-communication-complaints-rag.mapper.js';
import { ManagerCommunicationComplaintsService } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-services/manager-communication-complaints.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';
import type {
  ManagerComplaintActorContext,
  ManagerComplaintKpisResult,
  ManagerComplaintMemberOption,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-types/manager-communication-complaints.types.js';

interface ManagerQueryRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractActor(req?: ManagerQueryRequest): ManagerComplaintActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Communication - Complaints')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:communication-complaints')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/complaints')
export class ManagerCommunicationComplaintsQueryController {
  constructor(private readonly service: ManagerCommunicationComplaintsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List member complaints for branch' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated complaints list' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async listComplaints(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerComplaintsQueryDto,
  ): Promise<ApiSuccess<ManagerCommunicationComplaintDomain[]> | unknown> {
    const res = await this.service.listComplaints(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerCommunicationComplaintsListToRag(res) : res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get aggregated complaint KPI counts for branch' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Aggregated complaint KPI summary' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  getKpis(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerComplaintKpisQueryDto,
  ): Promise<ApiSuccess<ManagerComplaintKpisResult>> {
    return this.service.getKpis(libraryId, query.branchId, extractActor(req));
  }

  @Get('member-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch member options for logging complaints' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Member dropdown options' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async listMemberOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerComplaintMemberOptionsQueryDto,
  ): Promise<ApiSuccess<ManagerComplaintMemberOption[]> | unknown> {
    const res = await this.service.listMemberOptions(libraryId, query.branchId, extractActor(req), query.search, query.limit);
    return query.format === 'rag' ? mapManagerCommunicationComplaintsListToRag(res) : res;
  }

  @Get(':id/contact')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_COMPLAINTS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Retrieve unmasked contact phone for a single non-anonymous complaint on WhatsApp dispatch' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Single complaint contact phone (null for anonymous)' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Complaint not found in tenant/branch scope' })
  getComplaintContact(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<ApiSuccess<{ id: string; studentPhone: string | null }>> {
    return this.service.getComplaintContact(libraryId, id, extractActor(req));
  }
}
