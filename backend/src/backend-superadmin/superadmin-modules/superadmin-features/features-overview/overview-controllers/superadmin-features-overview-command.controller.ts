// RESPONSIBILITY: HTTP boundary of features-overview: serves POST /superadmin/features/overview/toggle, PUT /superadmin/features/overview/plan-entitlements, POST /superadmin/features/overview/simulate-guard; verifies the actor via guards and delegates to SuperadminFeaturesOverviewPlatformToggleService, SuperadminFeaturesOverviewPlanEntitlementUpdateService, SuperadminFeaturesOverviewApiGuardSimulationService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminFeaturesOverviewCommandController -> SuperadminFeaturesOverviewPlatformToggleService | SuperadminFeaturesOverviewPlanEntitlementUpdateService | SuperadminFeaturesOverviewApiGuardSimulationService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpStatus, Post, Put, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import {
  SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SuperadminFeaturesOverviewApiGuardSimulationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-api-guard-simulation.service.js';
import { SuperadminFeaturesOverviewPlanEntitlementUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-plan-entitlement-update.service.js';
import { SuperadminFeaturesOverviewPlatformToggleService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-platform-toggle.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - features-overview')
@Controller([SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX, `api/v1/${SUPERADMIN_FEATURES_OVERVIEW_ROUTE_PREFIX}`])
export class SuperadminFeaturesOverviewCommandController {
  constructor(
    private readonly toggleService: SuperadminFeaturesOverviewPlatformToggleService,
    private readonly planEntitlementService: SuperadminFeaturesOverviewPlanEntitlementUpdateService,
    private readonly simulationService: SuperadminFeaturesOverviewApiGuardSimulationService,
  ) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST features-overview (toggle)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Platform module toggle updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid toggle payload.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Target module not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Post('toggle')
  toggle(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.toggleService.execute(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'PUT features-overview (plan-entitlements)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Plan entitlements updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid entitlement payload.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Target module not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Put('plan-entitlements')
  updateEntitlements(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.planEntitlementService.execute(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST features-overview (simulate-guard)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'API guard simulation completed.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid simulation payload.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Target module not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Post('simulate-guard')
  simulateGuard(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.simulationService.simulate(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
