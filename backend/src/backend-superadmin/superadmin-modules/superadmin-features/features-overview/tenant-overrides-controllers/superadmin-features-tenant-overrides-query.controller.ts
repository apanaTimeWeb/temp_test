// RESPONSIBILITY: HTTP boundary of features-tenant-overrides: serves GET /superadmin/features/tenant-overrides; verifies the actor via guards and delegates to SuperadminFeaturesTenantOverridesQueryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminFeaturesTenantOverridesQueryController -> SuperadminFeaturesTenantOverridesQueryService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import {
  SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-constants/superadmin-features-tenant-overrides-constants.js';
import { SuperadminFeaturesTenantOverridesRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-mappers/superadmin-features-tenant-overrides-rag.mapper.js';
import { SuperadminFeaturesTenantOverridesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-services/superadmin-features-tenant-overrides-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - features-tenant-overrides')
@Controller([
  SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX,
  `api/v1/${SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX}`,
  'superadmin/features/overview/tenant-overrides',
  'api/v1/superadmin/features/overview/tenant-overrides',
])
export class SuperadminFeaturesTenantOverridesQueryController {
  constructor(private readonly service: SuperadminFeaturesTenantOverridesQueryService) {}

  @ApiOperation({ summary: 'GET features-tenant-overrides (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant feature overrides retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid tenantId query parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('tenantId') tenantId?: string,
    @Query('format') format?: string,
  ) {
    const res = await this.service.list(this.extractActor(req), tenantId);
    if (format === 'rag') {
      return SuperadminFeaturesTenantOverridesRagMapper.toRagDocument(
        res.items as unknown as readonly Record<string, unknown>[],
      );
    }
    return res;
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
