// RESPONSIBILITY: Thin query controller for manager branch info with verified actor and envelope RAG (Rule 48).
// FLOW: HTTP GET -> ManagerSettingsBranchInfoQueryController -> ManagerSettingsBranchInfoService -> response envelope

import { Controller, Get, Header, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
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
import { MANAGER_BRANCH_INFO_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-constants/manager-settings-branch-info.constants.js';
import { ManagerBranchInfoQueryDto } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-dto/manager-settings-branch-info.dto.js';
import { mapManagerSettingsBranchInfoListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-mappers/manager-settings-branch-info-rag.mapper.js';
import { ManagerSettingsBranchInfoService } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-services/manager-settings-branch-info.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerBranchInfoDomain,
  ManagerBranchInfoWifiCredentialsDomain,
} from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-domain/manager-settings-branch-info.domain.js';
import type { ManagerBranchInfoActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-types/manager-settings-branch-info.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractActor(req: AuthenticatedRequest): ManagerBranchInfoActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Settings - Branch Info')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:settings-branch-info')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/settings/branch-info')
export class ManagerSettingsBranchInfoQueryController {
  constructor(private readonly service: ManagerSettingsBranchInfoService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_BRANCH_INFO_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get branch profile, timings, support contact, and masked Wi-Fi metadata' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Branch info envelope (wifiPassword masked) or PII/secret-free RAG projection' })
  async getBranchInfo(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerBranchInfoQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerBranchInfoDomain> | unknown> {
    const result = await this.service.getBranchInfo(libraryId, query.branchId, extractActor(req));
    return query.format === 'rag' ? mapManagerSettingsBranchInfoListToRag(result) : result;
  }

  @Get('wifi-credentials')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  @Header('Pragma', 'no-cache')
  @SetMetadata('rateLimitTier', MANAGER_BRANCH_INFO_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get student Wi-Fi credentials explicitly for QR standee rendering (no-store)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Un-cached student Wi-Fi credentials envelope' })
  getWifiCredentials(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerBranchInfoQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerBranchInfoWifiCredentialsDomain>> {
    return this.service.getWifiCredentials(libraryId, query.branchId, extractActor(req));
  }
}
