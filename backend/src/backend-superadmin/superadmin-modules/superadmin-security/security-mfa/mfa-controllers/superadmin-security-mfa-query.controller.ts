// RESPONSIBILITY: HTTP boundary of security-mfa: serves GET /superadmin/security/mfa; verifies the actor via guards and delegates to SuperadminSecurityMfaService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityMfaQueryController -> SuperadminSecurityMfaService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseFilters, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - security-mfa')
@Controller(['superadmin/security/mfa', 'api/v1/superadmin/security/mfa'])
export class SuperadminSecurityMfaQueryController {
  constructor(private readonly service: SuperadminSecurityMfaService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET security-mfa (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: 200, description: 'MFA policy retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'MFA policy not configured.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @Get()
  async getPolicy(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Query('format') format?: string,
  ) {
    const res = await this.service.getPolicy(this.extractActor(req));
    if (format === 'rag') {
      return { format: 'rag', data: res };
    }
    return res;
  }

  @ApiOperation({ summary: 'GET security-mfa recovery codes' })
  @Get('recovery-codes')
  getRecoveryCodes(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
  ) {
    return this.service.getRecoveryCodes(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET security-mfa admin enrollments' })
  @Get('enrollments')
  listEnrollments(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Query() query: Record<string, unknown>,
  ) {
    return this.service.listEnrollments(this.extractActor(req), query);
  }
}
