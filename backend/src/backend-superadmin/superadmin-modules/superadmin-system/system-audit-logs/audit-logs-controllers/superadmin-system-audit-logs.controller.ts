// RESPONSIBILITY: HTTP boundary of system-audit-logs: serves GET /superadmin/system/audit-logs; verifies the actor via guards and delegates to SuperadminSystemAuditLogsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSystemAuditLogsController -> SuperadminSystemAuditLogsService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseFilters, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSystemAuditLogsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-dto/superadmin-system-audit-logs-filter.dto.js';
import { SuperadminSystemAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-services/superadmin-system-audit-logs.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - system-audit-logs')
@Controller(['superadmin/system/audit-logs', 'api/v1/superadmin/system/audit-logs'])
export class SuperadminSystemAuditLogsController {
  constructor(private readonly service: SuperadminSystemAuditLogsService) {}

  @ApiOperation({ summary: 'List system audit logs (supports optional filtering, pagination, and ?format=rag)' })
  @ApiResponse({ status: 200, description: 'System audit logs retrieved successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters.' })
  @ApiResponse({ status: 403, description: 'Forbidden: missing superadmin.system.audit_logs.view permission.' })
  @ApiResponse({ status: 500, description: 'Database query failed or data source unavailable.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Query() query: SuperadminSystemAuditLogsFilterDto = {},
  ) {
    return this.service.list(resolveVerifiedSuperadminActor(req), query);
  }
}
