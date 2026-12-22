// RESPONSIBILITY: HTTP write boundary of features-tenant-overrides: serves POST root and DELETE /:overrideId (no SQL).
// FLOW: HTTP request -> Guards -> SuperadminResponseInterceptor -> SuperadminIdempotencyInterceptor -> CommandController -> Service

import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, HttpStatus, Param, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_FEATURES_TENANT_OVERRIDES_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-constants/superadmin-features-tenant-overrides-constants.js';
import { SuperadminFeaturesTenantOverridesQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/tenant-overrides-services/superadmin-features-tenant-overrides-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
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
export class SuperadminFeaturesTenantOverridesCommandController {
  constructor(private readonly service: SuperadminFeaturesTenantOverridesQueryService) {}

  @ApiOperation({ summary: 'POST features-tenant-overrides (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Tenant feature override saved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid tenant feature override payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Override conflict or soft-deleted.' })
  @Post()
  save(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.save(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'DELETE features-tenant-overrides (:overrideId)' })
  @ApiParam({ name: 'overrideId', description: 'Identifier of the tenant feature override to delete.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Tenant feature override deleted successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid overrideId parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Tenant feature override not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Delete(':overrideId')
  remove(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('overrideId') overrideId: string) {
    return this.service.remove(this.extractActor(req), overrideId);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
