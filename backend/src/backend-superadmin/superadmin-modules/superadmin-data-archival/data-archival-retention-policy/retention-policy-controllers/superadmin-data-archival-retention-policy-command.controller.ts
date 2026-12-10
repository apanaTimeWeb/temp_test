// RESPONSIBILITY: HTTP boundary of data-archival-retention-policy: serves PUT /superadmin/data-archival/retention-policy, POST /superadmin/data-archival/retention-policy/retention/rules, PATCH /superadmin/data-archival/retention-policy/retention/rules/:id, POST /superadmin/data-archival/retention-policy/archive/records/:id/unarchive, POST /superadmin/data-archival/retention-policy/archive/records/:id/legal-hold; verifies the actor via guards and delegates to SuperadminDataArchivalRetentionPolicyService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminDataArchivalRetentionPolicyCommandController -> SuperadminDataArchivalRetentionPolicyService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - data-archival-retention-policy')
@Controller(['superadmin/data-archival/retention-policy', 'api/v1/superadmin/data-archival/retention-policy', 'superadmin/data', 'api/v1/superadmin/data'])
export class SuperadminDataArchivalRetentionPolicyCommandController {
  constructor(private readonly service: SuperadminDataArchivalRetentionPolicyService) {}

  @ApiOperation({ summary: 'PUT data-archival-retention-policy (root)' })
  @Put()
  updatePolicy(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.updatePolicy(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST data-archival-retention-policy (retention/rules)' })
  @Post('retention/rules')
  createRule(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.updatePolicy(req, body);
  }

  @ApiOperation({ summary: 'PATCH data-archival-retention-policy (retention/rules/:id)' })
  @Patch('retention/rules/:id')
  updateRule(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    void id;
    return this.updatePolicy(req, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST data-archival-retention-policy (archive/records/:id/unarchive)' })
  @Post('archive/records/:id/unarchive')
  unarchiveRecord(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string) {
    return this.service.unarchiveRecord(this.extractActor(req), id);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST data-archival-retention-policy (archive/records/:id/legal-hold)' })
  @Post('archive/records/:id/legal-hold')
  legalHoldRecord(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('id') id: string, @Body() body: unknown) {
    void body;
    return this.service.legalHoldRecord(this.extractActor(req), id);
  }
}
