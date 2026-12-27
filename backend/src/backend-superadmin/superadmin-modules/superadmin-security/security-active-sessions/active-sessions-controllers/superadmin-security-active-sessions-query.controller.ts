// RESPONSIBILITY: HTTP boundary of security-active-sessions: serves GET /superadmin/security/active-sessions; verifies actor via guards and delegates to service (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityActiveSessionsQueryController -> SuperadminSecurityActiveSessionsService -> SuperadminResponseInterceptor | RAG mapper

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-constants/superadmin-security-active-sessions-constants.js';
import { SuperadminSecurityActiveSessionsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-exceptions/superadmin-security-active-sessions-exceptions.js';
import { mapActiveSessionsToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-mappers/superadmin-security-active-sessions-rag.mapper.js';
import {
  SuperadminSecurityActiveSessionsService,
  type ActiveSessionsListResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-active-sessions')
@Controller(['superadmin/security/active-sessions', 'api/v1/superadmin/security/active-sessions'])
export class SuperadminSecurityActiveSessionsQueryController {
  constructor(private readonly service: SuperadminSecurityActiveSessionsService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET security-active-sessions (root)' })
  @ApiQuery({ name: 'page', required: false, description: '1-based page number (max 10000).' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (max 100).' })
  @ApiQuery({ name: 'scope', required: false, enum: ['all', 'superadmin', 'library_admin'] })
  @ApiQuery({ name: 'search', required: false, description: 'Optional filter text (max 128 chars).' })
  @ApiQuery({ name: 'dateFrom', required: false, description: 'Optional start date YYYY-MM-DD (inclusive).' })
  @ApiQuery({ name: 'dateTo', required: false, description: 'Optional end date YYYY-MM-DD (inclusive).' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active sessions listed.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters or format.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get()
  async list(
    @Req() req: ReqShape,
    @Query() query: Record<string, unknown>,
  ): Promise<ActiveSessionsListResult | string> {
    const rawFormat = query?.format;
    if (rawFormat !== undefined && rawFormat !== 'json' && rawFormat !== 'rag') {
      throw new SuperadminSecurityActiveSessionsValidationException(
        SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS.ERROR_CODES.INVALID_FORMAT,
        'Query parameter format must be either "json" or "rag".',
        'errors.invalidFormat',
      );
    }
    const res = await this.service.list(this.extractActor(req), query);
    if (rawFormat === 'rag') {
      return mapActiveSessionsToRagMarkdown(res.items, res.scopeCounts);
    }
    return res;
  }
}
