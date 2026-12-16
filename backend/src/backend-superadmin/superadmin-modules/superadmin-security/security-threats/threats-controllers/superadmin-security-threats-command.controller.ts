// RESPONSIBILITY: HTTP command controller for superadmin-security-threats (report + mitigate).
// FLOW: HTTP request -> SuperadminSecurityThreatsCommandController -> SuperadminSecurityThreatsService -> PostgreSQL

import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Param, Patch, Post, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSecurityThreatsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-services/superadmin-security-threats.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - security-threats')
@Controller(['superadmin/security/threats', 'api/v1/superadmin/security/threats'])
@UseInterceptors(SuperadminIdempotencyInterceptor)
export class SuperadminSecurityThreatsCommandController {
  constructor(private readonly service: SuperadminSecurityThreatsService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'POST security-threats (report new incident)' })
  @ApiResponse({ status: 201, description: 'Threat incident persisted.' })
  @ApiResponse({ status: 400, description: 'Invalid threat payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @Post()
  report(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Body()
    body: {
      severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      sourceIp: string;
      description: string;
      targetEmail?: string;
      reason?: string;
    },
  ) {
    return this.service.report(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'PATCH security-threats/:id/mitigate (mark incident mitigated)' })
  @ApiParam({ name: 'id', description: 'Threat record ID' })
  @ApiResponse({ status: 200, description: 'Threat incident marked mitigated.' })
  @ApiResponse({ status: 400, description: 'Invalid threat ID.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Threat incident not found.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @Patch(':id/mitigate')
  mitigate(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Param('id') id: string,
  ) {
    return this.service.mitigate(this.extractActor(req), id);
  }
}
