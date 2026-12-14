// RESPONSIBILITY: HTTP boundary of export-management: serves POST /superadmin/export/management, POST /superadmin/export/management/trigger, POST /superadmin/export/management/jobs/:id/cancel; verifies the actor via guards and delegates to SuperadminExportManagementService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminExportManagementCommandController -> SuperadminExportManagementService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpStatus, Param, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-services/superadmin-export-management.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - export-management')
@Controller(['superadmin/export/management', 'api/v1/superadmin/export/management', 'superadmin/data/exports', 'api/v1/superadmin/data/exports'])
export class SuperadminExportManagementCommandController {
  constructor(private readonly service: SuperadminExportManagementService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST export-management (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Export job queued successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export request payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Post()
  requestExport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.requestExport(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST export-management (trigger)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Export job queued successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export request payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Post('trigger')
  triggerExport(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.requestExport(req, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST export-management (jobs/:id/cancel)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Export job cancelled successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export job id.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Export job not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Export job cannot be cancelled in its current state.' })
  @Post('jobs/:id/cancel')
  cancelExport(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
  ) {
    return this.service.cancelExport(this.extractActor(req), id);
  }
}
