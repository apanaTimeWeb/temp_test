// RESPONSIBILITY: HTTP command boundary of data-archival-retention-policy with RBAC, idempotency, validation pipe, and OpenAPI metadata.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminIdempotencyInterceptor -> SuperadminValidationPipe -> SuperadminDataArchivalRetentionPolicyCommandController

import { Body, Controller, HttpStatus, Param, Patch, Post, Put, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminIdempotencyInterceptor)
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
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Put()
  updatePolicy(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.service.updatePolicy(resolveVerifiedSuperadminActor(req), body);
  }

  @ApiOperation({ summary: 'POST data-archival-retention-policy (retention/rules)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Retention rule created.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid retention rule payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post('retention/rules')
  createRule(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.service.createRule(resolveVerifiedSuperadminActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH data-archival-retention-policy (retention/rules/:id)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Retention rule updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid rule ID or payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Patch('retention/rules/:id')
  updateRule(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.service.updateRule(resolveVerifiedSuperadminActor(req), id, body);
  }

  @ApiOperation({ summary: 'POST data-archival-retention-policy (archive/records/:id/unarchive)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Archive record queued for unarchive.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid record ID.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post('archive/records/:id/unarchive')
  unarchiveRecord(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
  ) {
    return this.service.unarchiveRecord(resolveVerifiedSuperadminActor(req), id);
  }

  @ApiOperation({ summary: 'POST data-archival-retention-policy (archive/records/:id/legal-hold)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Legal hold updated on archived record.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid record ID or payload.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Post('archive/records/:id/legal-hold')
  legalHoldRecord(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.service.legalHoldRecord(resolveVerifiedSuperadminActor(req), id, body);
  }
}
