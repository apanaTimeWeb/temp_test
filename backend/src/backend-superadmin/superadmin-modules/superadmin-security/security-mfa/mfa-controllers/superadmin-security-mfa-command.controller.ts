// RESPONSIBILITY: HTTP command boundary of security-mfa: serves PUT /, POST /recovery-codes/regenerate, POST /enrollments/:id/test-auth.
// FLOW: HTTP request -> SuperadminSecurityMfaCommandController -> SuperadminSecurityMfaService -> SuperadminResponseInterceptor

import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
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
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSecurityMfaService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-services/superadmin-security-mfa.service.js';
import type {
  MfaRecoveryCodesRecord,
  MfaTestAuthResult,
  SuperadminSecurityMfaPolicy,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-types/superadmin-security-mfa-types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-mfa')
@Controller(['superadmin/security/mfa', 'api/v1/superadmin/security/mfa'])
export class SuperadminSecurityMfaCommandController {
  constructor(private readonly service: SuperadminSecurityMfaService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT security-mfa (root)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'MFA policy updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid MFA policy payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'MFA policy conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @HttpCode(HttpStatus.OK)
  @Put()
  updatePolicy(@Req() req: ReqShape, @Body() body: unknown): Promise<SuperadminSecurityMfaPolicy> {
    return this.service.updatePolicy(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'POST regenerate emergency recovery codes' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Emergency recovery codes regenerated.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @HttpCode(HttpStatus.OK)
  @Post('recovery-codes/regenerate')
  regenerateRecoveryCodes(@Req() req: ReqShape): Promise<MfaRecoveryCodesRecord> {
    return this.service.regenerateRecoveryCodes(this.extractActor(req));
  }

  @ApiOperation({ summary: 'POST dispatch MFA verification test auth' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key for safe retries.' })
  @ApiParam({ name: 'id', required: true, description: 'Enrollment record identifier.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'MFA test-auth challenge recorded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid enrollment identifier.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Enrollment record not found.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @HttpCode(HttpStatus.OK)
  @Post('enrollments/:id/test-auth')
  dispatchTestAuth(@Req() req: ReqShape, @Param('id') id: string): Promise<MfaTestAuthResult> {
    return this.service.dispatchTestAuth(this.extractActor(req), id);
  }
}
