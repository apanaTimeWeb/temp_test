// RESPONSIBILITY: HTTP boundary of security-mfa: serves PUT /superadmin/security/mfa; verifies the actor via guards and delegates to SuperadminSecurityMfaService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityMfaCommandController -> SuperadminSecurityMfaService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Put, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - security-mfa')
@Controller(['superadmin/security/mfa', 'api/v1/superadmin/security/mfa'])
@UseInterceptors(SuperadminIdempotencyInterceptor)
export class SuperadminSecurityMfaCommandController {
  constructor(private readonly service: SuperadminSecurityMfaService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT security-mfa (root)' })
  @ApiResponse({ status: 200, description: 'MFA policy updated.' })
  @ApiResponse({ status: 400, description: 'Invalid MFA policy payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @Put()
  updatePolicy(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Body() body: unknown,
  ) {
    return this.service.updatePolicy(this.extractActor(req), body);
  }
}
