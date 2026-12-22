// RESPONSIBILITY: HTTP boundary of integrations-logs: serves GET /superadmin/integrations/logs, GET /superadmin/integrations/logs/:logId; verifies the actor via guards and delegates to SuperadminIntegrationsLogsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminIntegrationsLogsController -> SuperadminIntegrationsLogsService -> response envelope

import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Param, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminIntegrationsLogsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-mappers/superadmin-integrations-logs-rag.mapper.js';
import { SuperadminIntegrationsLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-services/superadmin-integrations-logs.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor)
@UsePipes(new SuperadminValidationPipe())
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - integrations-logs')
@Controller(['superadmin/integrations/logs', 'api/v1/superadmin/integrations/logs'])
export class SuperadminIntegrationsLogsController {
  constructor(private readonly service: SuperadminIntegrationsLogsService) {}

  @ApiOperation({ summary: 'GET integrations-logs (root)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Integration diagnostic logs retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
    @Query('providerKey') providerKey?: string,
    @Query('statusCode') statusCode?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const filter = {
      ...(providerKey ? { providerKey } : {}),
      ...(statusCode ? { statusCode } : {}),
      ...(page ? { page } : {}),
      ...(limit ? { limit } : {}),
    };
    const res = await this.service.list(resolveVerifiedSuperadminActor(req), filter);
    if (format === 'rag') {
      return SuperadminIntegrationsLogsRagMapper.toRagDocument(res.items);
    }
    return res;
  }

  @ApiOperation({ summary: 'GET integrations-logs (:logId)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Integration diagnostic log retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid logId parameter.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Integration diagnostic log not found.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient permissions.' })
  @Get(':logId')
  getLogById(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Param('logId') logId: string,
  ) {
    return this.service.getById(resolveVerifiedSuperadminActor(req), logId);
  }
}
