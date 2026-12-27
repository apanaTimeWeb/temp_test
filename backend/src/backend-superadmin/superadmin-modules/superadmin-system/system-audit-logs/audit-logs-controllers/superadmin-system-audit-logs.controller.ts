// RESPONSIBILITY: HTTP boundary of system-audit-logs: serves GET /superadmin/system/audit-logs; verifies the actor via guards and delegates to SuperadminSystemAuditLogsService.
// FLOW: HTTP request -> SuperadminSystemAuditLogsController -> SuperadminSystemAuditLogsService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Controller,
  Get,
  HttpStatus,
  Query,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SYSTEM_AUDIT_LOGS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-constants/superadmin-system-audit-logs-constants.js';
import { SuperadminSystemAuditLogsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-dto/superadmin-system-audit-logs-filter.dto.js';
import { SuperadminSystemAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-services/superadmin-system-audit-logs.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - system-audit-logs')
@Controller([SUPERADMIN_SYSTEM_AUDIT_LOGS_ROUTE_PREFIX, `api/v1/${SUPERADMIN_SYSTEM_AUDIT_LOGS_ROUTE_PREFIX}`])
export class SuperadminSystemAuditLogsController {
  constructor(private readonly service: SuperadminSystemAuditLogsService) {}

  @ApiOperation({ summary: 'List system audit logs (supports filtering, pagination, and ?format=rag)' })
  @ApiQuery({ name: 'action', required: false, type: String })
  @ApiQuery({ name: 'actorId', required: false, type: String })
  @ApiQuery({ name: 'libraryId', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'dateFrom', required: false, type: String })
  @ApiQuery({ name: 'dateTo', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'System audit logs retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden: missing superadmin.system.audit_logs.view permission.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Database query failed or data source unavailable.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Query() query: SuperadminSystemAuditLogsFilterDto = {},
  ) {
    return this.service.list(resolveVerifiedSuperadminActor(req), query);
  }
}
