// RESPONSIBILITY: Thin query controller for group admissions with verified actor, Swagger, and envelope RAG.
// FLOW: HTTP GET -> ManagerMembersGroupAdmissionQueryController -> ManagerMembersGroupAdmissionService

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { MANAGER_GROUP_ADMISSION_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';
import { ManagerGroupAdmissionListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-dto/manager-members-group-admission.dto.js';
import { mapManagerMembersGroupAdmissionListToRag } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-mappers/manager-members-group-admission-rag.mapper.js';
import { ManagerMembersGroupAdmissionService } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-services/manager-members-group-admission.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerGroupAdmissionDomain } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type {
  ManagerGroupActorContext,
  ManagerGroupOptionsPayload,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-types/manager-members-group-admission.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerGroupActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Members - Group Admission')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:members-group-admission')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/group-admission')
export class ManagerMembersGroupAdmissionQueryController {
  constructor(private readonly service: ManagerMembersGroupAdmissionService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_GROUP_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List group admission batches' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated group admission batches envelope (or RAG projection)' })
  async listGroups(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerGroupAdmissionListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain[]> | unknown> {
    const result = await this.service.listGroups(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerMembersGroupAdmissionListToRag(result);
    }
    return result;
  }

  @Get('branch-context')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_GROUP_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get active branch context for group admission' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Scoped branch context envelope' })
  getBranchContext(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ branchId: string | null }>> {
    return this.service.getBranchContext(libraryId, extractVerifiedActor(req));
  }

  @Get('options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_GROUP_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get plans, shifts, and free seats for group admission' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Scoped admission options envelope' })
  getOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerGroupAdmissionListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerGroupOptionsPayload>> {
    return this.service.getGroupOptions(libraryId, query.branchId, extractVerifiedActor(req));
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_GROUP_ADMISSION_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get group admission batch detail with enrolled members' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Group admission detail envelope' })
  getGroupById(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerGroupAdmissionDomain>> {
    return this.service.getGroupById(libraryId, id, extractVerifiedActor(req));
  }
}
