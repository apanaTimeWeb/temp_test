// RESPONSIBILITY: HTTP query boundary of data-archival-retention-policy with RBAC, validation pipe, and OpenAPI metadata.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminDataArchivalRetentionPolicyQueryController

import { Controller, Get, HttpStatus, Query, Req, UseGuards, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - data-archival-retention-policy')
@Controller([
  'superadmin/data-archival/retention-policy',
  'api/v1/superadmin/data-archival/retention-policy',
  'superadmin/data',
  'api/v1/superadmin/data',
])
export class SuperadminDataArchivalRetentionPolicyQueryController {
  constructor(private readonly service: SuperadminDataArchivalRetentionPolicyService) {}

  @ApiOperation({ summary: 'GET data-archival-retention-policy (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Retention policy or RAG projection.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  getPolicy(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: 'json' | 'rag',
  ) {
    return this.service.getPolicy(resolveVerifiedSuperadminActor(req), format);
  }

  @ApiOperation({ summary: 'GET data-archival-retention-policy (retention/overview)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Retention overview policy and archival counts.' })
  @Get('retention/overview')
  getRetentionOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.getOverview(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET data-archival-retention-policy (retention/rules)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of retention rules.' })
  @Get('retention/rules')
  listRetentionRules(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.service.listRules(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'GET data-archival-retention-policy (archive/records)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of archived records.' })
  @Get('archive/records')
  listArchiveRecords(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('entityType') entityType?: string,
    @Query('storageTier') storageTier?: string,
  ) {
    return this.service.listArchiveRecords(resolveVerifiedSuperadminActor(req), { entityType, storageTier });
  }
}
