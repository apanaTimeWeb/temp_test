// RESPONSIBILITY: HTTP command boundary of data-archival-retention-policy with RBAC, response envelope, idempotency, validation pipe, and OpenAPI metadata.
// FLOW: HTTP request -> Guards -> SuperadminResponseInterceptor -> SuperadminIdempotencyInterceptor -> SuperadminValidationPipe -> Controller -> Service

import { Body, Controller, HttpStatus, Param, Patch, Post, Put, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

type SuperadminRequest = { user?: Record<string, unknown>; headers?: Record<string, string | undefined> };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor, SuperadminIdempotencyInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - data-archival-retention-policy')
@Controller([
  'superadmin/data-archival/retention-policy',
  'api/v1/superadmin/data-archival/retention-policy',
  'superadmin/data',
  'api/v1/superadmin/data',
])
export class SuperadminDataArchivalRetentionPolicyCommandController {
  constructor(private readonly service: SuperadminDataArchivalRetentionPolicyService) {}

  @ApiOperation({ summary: 'PUT data-archival-retention-policy (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Retention policy updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid retention policy payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Policy row is soft-deleted or unavailable.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Put()
  updatePolicy(@Req() req: SuperadminRequest, @Body() body: unknown) {
    return this.service.updatePolicy(resolveVerifiedSuperadminActor(req), body);
  }

  @ApiOperation({ summary: 'POST data-archival-retention-policy (retention/rules)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Retention rule created.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid retention rule payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate retention rule conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Post('retention/rules')
  createRule(@Req() req: SuperadminRequest, @Body() body: unknown) {
    return this.service.createRule(resolveVerifiedSuperadminActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH data-archival-retention-policy (retention/rules/:id)' })
  @ApiParam({ name: 'id', description: 'Retention rule identifier.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Retention rule updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid rule ID or payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Retention rule is soft-deleted or unavailable.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Patch('retention/rules/:id')
  updateRule(@Req() req: SuperadminRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.service.updateRule(resolveVerifiedSuperadminActor(req), id, body);
  }

  @ApiOperation({ summary: 'POST data-archival-retention-policy (archive/records/:id/unarchive)' })
  @ApiParam({ name: 'id', description: 'Archive record identifier.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Archive record queued for unarchive.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid record ID or active legal hold.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Archive record action row is soft-deleted.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Post('archive/records/:id/unarchive')
  unarchiveRecord(@Req() req: SuperadminRequest, @Param('id') id: string) {
    return this.service.unarchiveRecord(resolveVerifiedSuperadminActor(req), id);
  }

  @ApiOperation({ summary: 'POST data-archival-retention-policy (archive/records/:id/legal-hold)' })
  @ApiParam({ name: 'id', description: 'Archive record identifier.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Legal hold updated on archived record.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid record ID or payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Archive record action row is soft-deleted.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database persistence error.' })
  @Post('archive/records/:id/legal-hold')
  legalHoldRecord(@Req() req: SuperadminRequest, @Param('id') id: string, @Body() body: unknown) {
    return this.service.legalHoldRecord(resolveVerifiedSuperadminActor(req), id, body);
  }

  @ApiOperation({ summary: 'POST data-archival-retention-policy (retention/sweep)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Evaluates active retention rules and returns eligible counts.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authentication context.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post('retention/sweep')
  runArchivalSweep(@Req() req: SuperadminRequest) {
    return this.service.runArchivalSweep(resolveVerifiedSuperadminActor(req));
  }
}
