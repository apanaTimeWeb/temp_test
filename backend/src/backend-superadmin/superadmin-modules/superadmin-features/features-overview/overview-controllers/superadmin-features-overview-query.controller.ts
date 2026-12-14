// RESPONSIBILITY: HTTP boundary of features-overview: serves GET /superadmin/features/overview; verifies the actor via guards and delegates to SuperadminFeaturesOverviewPlatformModuleStateQueryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminFeaturesOverviewQueryController -> SuperadminFeaturesOverviewPlatformModuleStateQueryService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import {
  SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SuperadminFeaturesOverviewPlatformModuleStateQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-platform-module-state-query.service.js';

import type { FeaturesOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - features-overview')
@Controller([SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX, `api/v1/${SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX}`])
export class SuperadminFeaturesOverviewQueryController {
  constructor(
    private readonly queryService: SuperadminFeaturesOverviewPlatformModuleStateQueryService,
  ) {}

  @ApiOperation({ summary: 'GET features-overview (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Platform module states retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: Record<string, unknown>,
    @Query('format') format?: string,
  ) {
    const actor: FeaturesOverviewActorContext = resolveVerifiedSuperadminActor(req);
    return this.queryService.execute(actor, { ...query, ...(format ? { format } : {}) });
  }

  @ApiOperation({ summary: 'GET features-overview (libraries)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Platform libraries and branches for feature override targeting.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get('libraries')
  listLibraries(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    const actor: FeaturesOverviewActorContext = resolveVerifiedSuperadminActor(req);
    return this.queryService.listLibraries(actor);
  }
}
