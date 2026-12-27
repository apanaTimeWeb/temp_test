// RESPONSIBILITY: Thin query controller for alumni records with verified actor scope, Swagger, and envelope RAG.
// FLOW: HTTP GET -> ManagerMembersAlumniQueryController -> ManagerMembersAlumniService -> ApiSuccess envelope

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { MANAGER_MEMBERS_ALUMNI_RATE_TIERS } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';
import { ManagerMembersAlumniListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-dto/manager-members-alumni.dto.js';
import { mapManagerMembersAlumniListToRag } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-mappers/manager-members-alumni-rag.mapper.js';
import { ManagerMembersAlumniService } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-services/manager-members-alumni.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';
import type {
  ManagerAlumniActiveMemberItem,
  ManagerAlumniActorContext,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-types/manager-members-alumni.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerAlumniActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Members - Alumni')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:members-alumni')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/members/alumni')
export class ManagerMembersAlumniQueryController {
  constructor(private readonly service: ManagerMembersAlumniService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ALUMNI_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List alumni records with exam/placement status and deposit settlement' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated alumni records envelope (or RAG projection)' })
  async listAlumni(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerMembersAlumniListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerMembersAlumniDomain[]> | unknown> {
    const result = await this.service.listAlumni(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerMembersAlumniListToRag(result);
    }
    return result;
  }

  @Get('active-members')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_MEMBERS_ALUMNI_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active members eligible for graduation archival' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active member options envelope' })
  async listActiveMembers(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerMembersAlumniListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerAlumniActiveMemberItem[]> | unknown> {
    const result = await this.service.listActiveMembers(libraryId, query.branchId, extractVerifiedActor(req), {
      search: query.search,
      page: query.page,
      limit: query.limit,
    });
    return query.format === 'rag' ? mapManagerMembersAlumniListToRag(result) : result;
  }
}
