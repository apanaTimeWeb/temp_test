// RESPONSIBILITY: HTTP boundary of security-overview: serves GET /superadmin/security/overview; verifies the actor via guards and delegates to SuperadminSecurityOverviewService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityOverviewQueryController -> SuperadminSecurityOverviewService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, Post, Query, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSecurityOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-mappers/superadmin-security-overview-rag.mapper.js';
import { SuperadminSecurityOverviewIsolationProbeRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-dto/superadmin-security-overview-isolation-probe-request.dto.js';
import { SuperadminSecurityOverviewImpersonationRequestDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-dto/superadmin-security-overview-impersonation-request.dto.js';
import { SuperadminSecurityOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-services/superadmin-security-overview.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - security-overview')
@Controller(['superadmin/security/overview', 'api/v1/superadmin/security/overview'])
export class SuperadminSecurityOverviewQueryController {
  constructor(private readonly service: SuperadminSecurityOverviewService) {}

  @ApiOperation({ summary: 'GET security-overview (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: 200, description: 'Security overview posture retrieved.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @Get()
  async getPosture(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Query('format') format?: string,
  ) {
    const posture = await this.service.getPosture(resolveVerifiedSuperadminActor(req));
    if (format === 'rag') {
      return SuperadminSecurityOverviewRagMapper.toRagDocument([
        posture as unknown as Record<string, unknown>,
      ]);
    }
    return posture;
  }

  @ApiOperation({ summary: 'GET security-overview (libraries)' })
  @ApiResponse({ status: 200, description: 'Registered library tenants for isolation probe testing.' })
  @Get('libraries')
  listLibraries(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return this.service.listLibraries(resolveVerifiedSuperadminActor(req));
  }

  @ApiOperation({ summary: 'POST security-overview (isolation-probe)' })
  @ApiResponse({ status: 200, description: 'Cross-tenant isolation verification verdict.' })
  @Post('isolation-probe')
  runIsolationProbe(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Body() dto: SuperadminSecurityOverviewIsolationProbeRequestDto,
  ) {
    return this.service.runIsolationProbe(resolveVerifiedSuperadminActor(req), dto);
  }

  @ApiOperation({ summary: 'GET security-overview (admins)' })
  @ApiResponse({ status: 200, description: 'Directory admin accounts for audited governance impersonation.' })
  @Get('admins')
  listAdminAccounts(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
  ) {
    return this.service.listAdminAccounts(resolveVerifiedSuperadminActor(req));
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST security-overview (impersonation)' })
  @ApiResponse({ status: 201, description: 'Audited impersonation session started and persisted.' })
  @Post('impersonation')
  startImpersonationSession(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Body() dto: SuperadminSecurityOverviewImpersonationRequestDto,
  ) {
    return this.service.startImpersonationSession(resolveVerifiedSuperadminActor(req), dto);
  }
}
