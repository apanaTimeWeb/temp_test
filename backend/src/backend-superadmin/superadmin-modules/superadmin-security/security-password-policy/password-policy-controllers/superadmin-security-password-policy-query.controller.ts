// RESPONSIBILITY: HTTP query boundary of security-password-policy: serves GET /superadmin/security/password-policy.
// FLOW: HTTP request -> SuperadminSecurityPasswordPolicyQueryController -> SuperadminSecurityPasswordPolicyService -> SuperadminResponseInterceptor | RAG mapper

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

import { SUPERADMIN_SECURITY_PASSWORD_POLICY_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-constants/superadmin-security-password-policy-constants.js';
import { SuperadminSecurityPasswordPolicyValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-exceptions/superadmin-security-password-policy-exceptions.js';
import { mapPasswordPolicyToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-mappers/superadmin-security-password-policy-rag.mapper.js';
import { SuperadminSecurityPasswordPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-services/superadmin-security-password-policy.service.js';
import type { SuperadminSecurityPasswordPolicy } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-types/superadmin-security-password-policy-types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-password-policy')
@Controller(['superadmin/security/password-policy', 'api/v1/superadmin/security/password-policy'])
export class SuperadminSecurityPasswordPolicyQueryController {
  constructor(private readonly service: SuperadminSecurityPasswordPolicyService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET security-password-policy (root)' })
  @ApiQuery({ name: 'format', required: false, enum: [...SUPERADMIN_SECURITY_PASSWORD_POLICY_CONSTANTS.ALLOWED_FORMATS] })
  @ApiResponse({ status: HttpStatus.OK, description: 'Password policy retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Unsupported format parameter.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Password policy not configured.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get()
  async getPolicy(
    @Req() req: ReqShape,
    @Query('format') format?: string,
  ): Promise<
    SuperadminSecurityPasswordPolicy | { format: 'rag'; markdown: string; data: SuperadminSecurityPasswordPolicy }
  > {
    if (format !== undefined && format !== 'json' && format !== 'rag') {
      throw new SuperadminSecurityPasswordPolicyValidationException(
        'SECURITY.PASSWORD_POLICY.INVALID_FORMAT',
        'Supported format values are json or rag.',
        'errors.invalid_format',
      );
    }
    const res = await this.service.getPolicy(this.extractActor(req));
    if (format === 'rag') {
      return mapPasswordPolicyToRagMarkdown(res);
    }
    return res;
  }
}
