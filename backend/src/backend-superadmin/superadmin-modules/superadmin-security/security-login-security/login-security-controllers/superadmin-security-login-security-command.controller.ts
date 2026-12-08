import { ApiOperation, ApiTags } from '@nestjs/swagger';
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, Put, Query, Req, UseGuards } from '@nestjs/common';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminSecurityLoginSecurityService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@ApiTags('Superadmin - security-login-security')
@Controller(['superadmin/security/login-security', 'api/v1/superadmin/security/login-security'])
export class SuperadminSecurityLoginSecurityCommandController {
  constructor(private readonly service: SuperadminSecurityLoginSecurityService) {}

  @ApiOperation({ summary: 'PUT security-login-security (root)' })
  @Put()
  updatePolicy(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.updatePolicy(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
