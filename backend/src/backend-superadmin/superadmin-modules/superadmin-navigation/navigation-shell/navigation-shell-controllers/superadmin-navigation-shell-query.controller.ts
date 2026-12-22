// RESPONSIBILITY: Nest CQRS query routes for superadmin-navigation/navigation-shell.
// FLOW: HTTP request -> SuperadminNavigationShellQueryController -> SuperadminNavigationShellService -> PostgreSQL

import { Controller, Get, HttpStatus, Query, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_NAVIGATION_SHELL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-constants/superadmin-navigation-shell-constants.js';
import { SuperadminNavigationShellException } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-exceptions/superadmin-navigation-shell-exceptions.js';
import {
  mapNavigationShellAlertsToRag,
  mapNavigationShellContextToRag,
} from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-mappers/superadmin-navigation-shell-rag.mapper.js';
import { SuperadminNavigationShellService } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-services/superadmin-navigation-shell.service.js';

type NavShellRequest = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
};

function assertValidFormat(format?: string): void {
  if (format !== undefined && format !== 'json' && format !== 'rag') {
    throw new SuperadminNavigationShellException(
      SUPERADMIN_NAVIGATION_SHELL_CONSTANTS.ERROR_CODES.INVALID_FORMAT,
      'Query parameter format must be either json or rag.',
      HttpStatus.BAD_REQUEST,
      'errors.navigation_shell_format_invalid',
    );
  }
}

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - navigation-shell')
@Controller('api/v1/superadmin/navigation/shell')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminNavigationShellQueryController {
  constructor(private readonly service: SuperadminNavigationShellService) {}

  @ApiOperation({ summary: 'GET superadmin navigation shell context' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Navigation shell context loaded.' })
  @Get('context')
  async getContext(@Req() req: NavShellRequest, @Query('format') format?: string) {
    assertValidFormat(format);
    const res = await this.service.getContext(resolveVerifiedSuperadminActor(req));
    if (format === 'rag') {
      return { success: true, message: 'OK', data: mapNavigationShellContextToRag(res.data), requestId: res.requestId, statusCode: HttpStatus.OK };
    }
    return res;
  }

  @ApiOperation({ summary: 'GET superadmin navigation shell alerts' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated platform alerts retrieved.' })
  @Get('alerts')
  async listAlerts(@Req() req: NavShellRequest, @Query() query: Record<string, unknown>, @Query('format') format?: string) {
    assertValidFormat(format);
    const res = await this.service.listAlerts(resolveVerifiedSuperadminActor(req), query);
    if (format === 'rag') {
      return {
        success: true,
        message: 'OK',
        data: mapNavigationShellAlertsToRag(res.data.items, res.data.unreadCount),
        requestId: res.requestId,
        statusCode: HttpStatus.OK,
      };
    }
    return res;
  }
}
