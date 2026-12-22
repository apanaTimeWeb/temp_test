// RESPONSIBILITY: HTTP boundary of security-login-security: serves GET / and GET /locked-accounts.
// FLOW: HTTP request -> SuperadminSecurityLoginSecurityQueryController -> SuperadminSecurityLoginSecurityService -> SuperadminResponseInterceptor | RAG mapper

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-constants/superadmin-security-login-security-constants.js';
import { SuperadminSecurityLoginSecurityValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-exceptions/superadmin-security-login-security-exceptions.js';
import { mapLoginPolicyToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-mappers/superadmin-security-login-security-rag.mapper.js';
import {
  SuperadminSecurityLoginSecurityService,
  type SuperadminSecurityLoginPolicy,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';

import type {
  LockedAccountRecord,
  LockedAccountsPaginationMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-types/superadmin-security-login-security-types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-login-security')
@Controller(['superadmin/security/login-security', 'api/v1/superadmin/security/login-security'])
export class SuperadminSecurityLoginSecurityQueryController {
  constructor(private readonly service: SuperadminSecurityLoginSecurityService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET security-login-security (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Login security policy retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid format parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Login security policy not configured.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get()
  async getPolicy(
    @Req() req: ReqShape,
    @Query('format') format?: string,
  ): Promise<SuperadminSecurityLoginPolicy | string> {
    if (format !== undefined && format !== 'json' && format !== 'rag') {
      throw new SuperadminSecurityLoginSecurityValidationException(
        SUPERADMIN_SECURITY_LOGIN_SECURITY_CONSTANTS.ERROR_CODES.INVALID_FORMAT,
        'Query parameter format must be either "json" or "rag".',
        'errors.invalidFormat',
      );
    }
    const res = await this.service.getPolicy(this.extractActor(req));
    if (format === 'rag') {
      return mapLoginPolicyToRagMarkdown(res);
    }
    return res;
  }

  @ApiOperation({ summary: 'GET security-login-security locked accounts' })
  @ApiQuery({ name: 'page', required: false, description: '1-based page number (max 10000).' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (max 100).' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Locked accounts retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid pagination query.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Get('locked-accounts')
  listLockedAccounts(
    @Req() req: ReqShape,
    @Query() query: Record<string, unknown>,
  ): Promise<{ total: number; items: LockedAccountRecord[]; meta: LockedAccountsPaginationMeta }> {
    return this.service.listLockedAccounts(this.extractActor(req), query);
  }
}
