// RESPONSIBILITY: HTTP boundary of security-audit-logs: serves GET /superadmin/security/audit-logs; verifies actor via guards and delegates to service (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityAuditLogsController -> SuperadminSecurityAuditLogsService -> SuperadminResponseInterceptor

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import {
  SuperadminSecurityAuditLogsQueryDto,
  type SuperadminSecurityAuditLogsJsonResponseDto,
  type SuperadminSecurityAuditLogsRagResponseDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-dto/superadmin-security-audit-logs-query.dto.js';
import { SuperadminSecurityAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-services/superadmin-security-audit-logs.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-audit-logs')
@Controller(['superadmin/security/audit-logs', 'api/v1/superadmin/security/audit-logs'])
export class SuperadminSecurityAuditLogsController {
  constructor(private readonly service: SuperadminSecurityAuditLogsService) {}

  @ApiOperation({ summary: 'GET security-audit-logs (root)' })
  @ApiQuery({ name: 'page', required: false, description: '1-based page number (max 10000).' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (max 100).' })
  @ApiQuery({ name: 'operation', required: false, description: 'Optional operation filter (max 120 chars).' })
  @ApiQuery({ name: 'actorId', required: false, description: 'Optional actorId filter (max 120 chars).' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Security audit logs retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() query: SuperadminSecurityAuditLogsQueryDto,
  ): Promise<SuperadminSecurityAuditLogsJsonResponseDto | SuperadminSecurityAuditLogsRagResponseDto> {
    return this.service.list(resolveVerifiedSuperadminActor(req), query);
  }
}
