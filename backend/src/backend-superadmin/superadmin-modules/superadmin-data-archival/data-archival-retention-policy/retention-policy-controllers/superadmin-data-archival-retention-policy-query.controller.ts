// RESPONSIBILITY: HTTP boundary of data-archival-retention-policy: serves GET /superadmin/data-archival/retention-policy, GET /superadmin/data-archival/retention-policy/retention/overview, GET /superadmin/data-archival/retention-policy/archive/records; verifies the actor via guards and delegates to SuperadminDataArchivalRetentionPolicyService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminDataArchivalRetentionPolicyQueryController -> SuperadminDataArchivalRetentionPolicyService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Put, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - data-archival-retention-policy')
@Controller(['superadmin/data-archival/retention-policy', 'api/v1/superadmin/data-archival/retention-policy', 'superadmin/data', 'api/v1/superadmin/data'])
export class SuperadminDataArchivalRetentionPolicyQueryController {
  constructor(private readonly service: SuperadminDataArchivalRetentionPolicyService) {}

  @ApiOperation({ summary: 'GET data-archival-retention-policy (root)' })
  @Get()
  getPolicy(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.service.getPolicy(this.extractActor(req))).then((res) => ({ format: 'rag', data: res }));
    }
    return this.service.getPolicy(this.extractActor(req));
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET data-archival-retention-policy (retention/overview)' })
  @Get('retention/overview')
  getRetentionOverview(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.getPolicy(req, 'json');
  }

  @ApiOperation({ summary: 'GET data-archival-retention-policy (retention/rules)' })
  @Get('retention/rules')
  listRetentionRules(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.getPolicy(req, 'json');
  }

  @ApiOperation({ summary: 'GET data-archival-retention-policy (archive/records)' })
  @Get('archive/records')
  listArchiveRecords(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return this.getPolicy(req, 'json');
  }
}
