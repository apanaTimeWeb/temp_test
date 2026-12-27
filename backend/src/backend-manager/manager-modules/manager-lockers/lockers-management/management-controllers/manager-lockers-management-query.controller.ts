// RESPONSIBILITY: Thin query controller for lockers matrix with verified actor scope, Swagger, and envelope RAG.
// FLOW: HTTP GET -> ManagerLockersManagementQueryController -> ManagerLockersManagementService -> ApiSuccess envelope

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
import { MANAGER_LOCKERS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import { ManagerLockersListQueryDto } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-dto/manager-lockers-management.dto.js';
import { mapManagerLockersManagementListToRag } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-mappers/manager-lockers-management-rag.mapper.js';
import { ManagerLockersManagementService } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-services/manager-lockers-management.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerLockerItemDomain } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import type {
  ManagerLockerActorContext,
  ManagerLockerMemberOption,
  ManagerLockerPolicy,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-types/manager-lockers-management.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerLockerActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Lockers - Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:lockers-management')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/lockers')
export class ManagerLockersManagementQueryController {
  constructor(private readonly service: ManagerLockersManagementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List lockers matrix with occupant, key number, and lost-key status' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated lockers envelope (or RAG projection)' })
  async listLockers(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerLockersListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerLockerItemDomain[]> | unknown> {
    const result = await this.service.listLockers(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerLockersManagementListToRag(result);
    }
    return result;
  }

  @Get('member-options')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch members eligible for locker allotment' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Eligible branch member options envelope' })
  listMemberOptions(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerLockersListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerLockerMemberOption[]>> {
    return this.service.listMemberOptions(libraryId, query.branchId, extractVerifiedActor(req), query.search);
  }

  @Get('policy')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Fetch active locker deposit and fine policy for the branch or library' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Locker policy envelope (or null when not configured)' })
  getLockerPolicy(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerLockersListQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerLockerPolicy | null>> {
    return this.service.getLockerPolicy(libraryId, query.branchId, extractVerifiedActor(req));
  }
}
