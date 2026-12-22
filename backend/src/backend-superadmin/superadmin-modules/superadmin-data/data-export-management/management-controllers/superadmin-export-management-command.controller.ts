// RESPONSIBILITY: HTTP command boundary of data-export-management with RBAC, response envelope, idempotency, and OpenAPI metadata.
// FLOW: HTTP request -> Guards -> SuperadminResponseInterceptor -> SuperadminIdempotencyInterceptor -> Pipe -> Controller -> Service

import { Body, Controller, HttpStatus, Param, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminExportManagementService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-services/superadmin-export-management.service.js';

type SuperadminRequest = { user?: Record<string, unknown>; headers?: Record<string, string | undefined> };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - export-management')
@Controller(['superadmin/export/management', 'api/v1/superadmin/export/management', 'superadmin/data/exports', 'api/v1/superadmin/data/exports'])
export class SuperadminExportManagementCommandController {
  constructor(private readonly service: SuperadminExportManagementService) {}

  @ApiOperation({ summary: 'POST export-management (root)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Export job queued successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export request payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate export job conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Post()
  requestExport(@Req() req: SuperadminRequest, @Body() body: unknown) {
    return this.service.requestExport(resolveVerifiedSuperadminActor(req), body);
  }

  @ApiOperation({ summary: 'POST export-management (trigger)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Export job queued successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export request payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate export job conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Post('trigger')
  triggerExport(@Req() req: SuperadminRequest, @Body() body: unknown) {
    return this.requestExport(req, body);
  }

  @ApiOperation({ summary: 'POST export-management (jobs/:id/cancel)' })
  @ApiParam({ name: 'id', description: 'Export job UUID.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Export job cancelled successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid export job id.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Export job not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Export job cannot be cancelled in its current state.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Post('jobs/:id/cancel')
  cancelExport(@Req() req: SuperadminRequest, @Param('id') id: string) {
    return this.service.cancelExport(resolveVerifiedSuperadminActor(req), id);
  }
}
