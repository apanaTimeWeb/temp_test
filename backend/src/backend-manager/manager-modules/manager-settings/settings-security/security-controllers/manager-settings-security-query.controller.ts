// RESPONSIBILITY: Thin query controller for manager security settings with entitlement guard, verified actor, and RAG (Rule 48).
// FLOW: HTTP GET -> ManagerSettingsSecurityQueryController -> ManagerSettingsSecurityService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { MANAGER_SECURITY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-constants/manager-settings-security.constants.js';
import { ManagerSettingsSecurityQueryDto } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';
import { mapManagerSettingsSecurityListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security-rag.mapper.js';
import { ManagerSettingsSecurityService } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSettingsSecurityOverviewDomain } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';
import type { ManagerSecurityActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-types/manager-settings-security.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; sessionId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractActor(req: AuthenticatedRequest): ManagerSecurityActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    sessionId: req.user?.sessionId,
    requestId: req.requestId,
  };
}

@ApiTags('Manager Settings - Security')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:settings-security')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/settings/security')
export class ManagerSettingsSecurityQueryController {
  constructor(private readonly service: ManagerSettingsSecurityService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get branch security policy and recent fraud/audit alerts' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Security overview envelope or deeply redacted RAG projection' })
  async getSecurityOverview(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
    @Query() query: ManagerSettingsSecurityQueryDto,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain> | unknown> {
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 50)));
    const page = Math.max(1, Number(query.page ?? 1));
    const sessionLimit = Math.min(100, Math.max(1, Number(query.sessionLimit ?? 50)));
    const sessionPage = Math.max(1, Number(query.sessionPage ?? 1));
    const result = await this.service.getSecurityOverview(
      libraryId,
      query.branchId,
      extractActor(req),
      limit,
      (page - 1) * limit,
      sessionLimit,
      (sessionPage - 1) * sessionLimit,
    );
    return query.format === 'rag' ? mapManagerSettingsSecurityListToRag(result) : result;
  }
}
