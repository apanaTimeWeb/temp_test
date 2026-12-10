// RESPONSIBILITY: HTTP boundary of api-access-keys: serves POST /superadmin/api-access/keys, DELETE /superadmin/api-access/keys/:keyId, POST /superadmin/api-access/keys/:keyId/rotate; verifies the actor via guards and delegates to SuperadminApiAccessKeysService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminApiAccessKeysCommandController -> SuperadminApiAccessKeysService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';

import { SuperadminApiAccessKeysService } from '@/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/keys-services/superadmin-api-access-keys.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - api-access-keys')
@Controller(['superadmin/api-access/keys', 'api/v1/superadmin/api-access/keys', 'superadmin/integrations/api-keys', 'api/v1/superadmin/integrations/api-keys'])
export class SuperadminApiAccessKeysCommandController {
  constructor(private readonly service: SuperadminApiAccessKeysService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST api-access-keys (root)' })
  @Post()
  issue(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.issue(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'DELETE api-access-keys (:keyId)' })
  @Delete(':keyId')
  revoke(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('keyId') keyId: string) {
    return this.service.revoke(this.extractActor(req), keyId);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST api-access-keys (:keyId/rotate)' })
  @Post(':keyId/rotate')
  rotate(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Param('keyId') keyId: string, @Body() body: unknown) {
    const payload = body && typeof body === 'object' ? { ...(body as Record<string, unknown>), rotateKeyId: keyId } : { rotateKeyId: keyId };
    return this.service.issue(this.extractActor(req), payload);
  }
}
