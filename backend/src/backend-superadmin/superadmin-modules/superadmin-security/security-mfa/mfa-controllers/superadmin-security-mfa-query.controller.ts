// RESPONSIBILITY: HTTP query boundary of security-mfa: serves GET /, GET /recovery-codes, GET /enrollments.
// FLOW: HTTP request -> SuperadminSecurityMfaQueryController -> SuperadminSecurityMfaService -> SuperadminResponseInterceptor | RAG mapper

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

import { SUPERADMIN_SECURITY_MFA_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-constants/superadmin-security-mfa-constants.js';
import { SuperadminSecurityMfaValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-exceptions/superadmin-security-mfa-exceptions.js';
import { mapMfaPolicyToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-mappers/superadmin-security-mfa-rag.mapper.js';
import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';
import type {
  MfaEnrollmentsListResult,
  MfaRecoveryCodesRecord,
  SuperadminSecurityMfaPolicy,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-types/superadmin-security-mfa-types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-mfa')
@Controller(['superadmin/security/mfa', 'api/v1/superadmin/security/mfa'])
export class SuperadminSecurityMfaQueryController {
  constructor(private readonly service: SuperadminSecurityMfaService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET security-mfa (root)' })
  @ApiQuery({ name: 'format', required: false, enum: [...SUPERADMIN_SECURITY_MFA_CONSTANTS.ALLOWED_FORMATS] })
  @ApiResponse({ status: HttpStatus.OK, description: 'MFA policy retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Unsupported format parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'MFA policy not configured.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get()
  async getPolicy(
    @Req() req: ReqShape,
    @Query('format') format?: string,
  ): Promise<
    SuperadminSecurityMfaPolicy | { format: 'rag'; markdown: string; data: SuperadminSecurityMfaPolicy }
  > {
    if (format !== undefined && format !== 'json' && format !== 'rag') {
      throw new SuperadminSecurityMfaValidationException(
        'SECURITY.MFA.INVALID_FORMAT',
        'Supported format values are json or rag.',
        'errors.invalid_format',
      );
    }
    const res = await this.service.getPolicy(this.extractActor(req));
    if (format === 'rag') {
      return mapMfaPolicyToRagMarkdown(res);
    }
    return res;
  }

  @ApiOperation({ summary: 'GET security-mfa recovery codes' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Recovery codes metadata retrieved.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get('recovery-codes')
  getRecoveryCodes(@Req() req: ReqShape): Promise<MfaRecoveryCodesRecord> {
    return this.service.getRecoveryCodes(this.extractActor(req));
  }

  @ApiOperation({ summary: 'GET security-mfa admin enrollments' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'role', required: false, enum: ['All', 'SuperAdmin', 'Admin'] })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated MFA enrollments retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid enrollments query parameters.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get('enrollments')
  listEnrollments(
    @Req() req: ReqShape,
    @Query() query: Record<string, unknown>,
  ): Promise<MfaEnrollmentsListResult> {
    return this.service.listEnrollments(this.extractActor(req), query);
  }
}
