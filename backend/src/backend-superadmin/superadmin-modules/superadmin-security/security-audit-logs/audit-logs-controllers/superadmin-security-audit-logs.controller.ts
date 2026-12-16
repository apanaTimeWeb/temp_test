// RESPONSIBILITY: HTTP boundary of security-audit-logs: serves GET /superadmin/security/audit-logs; verifies the actor via guards and delegates to SuperadminSecurityAuditLogsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityAuditLogsController -> SuperadminSecurityAuditLogsService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseFilters, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSecurityAuditLogsQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-dto/superadmin-security-audit-logs-query.dto.js';
import { SuperadminSecurityAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-services/superadmin-security-audit-logs.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - security-audit-logs')
@Controller(['superadmin/security/audit-logs', 'api/v1/superadmin/security/audit-logs'])
export class SuperadminSecurityAuditLogsController {
  constructor(private readonly service: SuperadminSecurityAuditLogsService) {}

  @ApiOperation({ summary: 'GET security-audit-logs (root)' })
  @ApiResponse({ status: 200, description: 'Security audit logs retrieved.' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: SuperadminSecurityAuditLogsQueryDto,
  ) {
    return this.service.list(resolveVerifiedSuperadminActor(req), query);
  }
}
