// RESPONSIBILITY: HTTP boundary of security-login-security: serves PUT /, POST /locked-accounts/:id/unlock, POST /locked-accounts/:id/recovery-link.
// FLOW: HTTP request -> SuperadminSecurityLoginSecurityCommandController -> SuperadminSecurityLoginSecurityService -> SuperadminResponseInterceptor

import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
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

import {
  SuperadminSecurityLoginSecurityService,
  type SuperadminSecurityLoginPolicy,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-login-security')
@Controller(['superadmin/security/login-security', 'api/v1/superadmin/security/login-security'])
export class SuperadminSecurityLoginSecurityCommandController {
  constructor(private readonly service: SuperadminSecurityLoginSecurityService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT security-login-security (root)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional UUID v4 idempotency key.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Login security policy updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid login security policy payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Conflict.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Put()
  updatePolicy(@Req() req: ReqShape, @Body() body: unknown): Promise<SuperadminSecurityLoginPolicy> {
    return this.service.updatePolicy(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'POST unlock locked account' })
  @ApiParam({ name: 'id', description: 'Locked account identifier.' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional UUID v4 idempotency key.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Locked account unlocked.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid account ID.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Locked account not found.' })
  @HttpCode(HttpStatus.OK)
  @Post('locked-accounts/:id/unlock')
  unlockAccount(@Req() req: ReqShape, @Param('id') id: string): Promise<{ unlocked: true; id: string }> {
    return this.service.unlockAccount(this.extractActor(req), id);
  }

  @ApiOperation({ summary: 'POST send recovery link to locked account' })
  @ApiParam({ name: 'id', description: 'Locked account identifier.' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional UUID v4 idempotency key.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Recovery link dispatch recorded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid account ID.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Locked account not found.' })
  @HttpCode(HttpStatus.OK)
  @Post('locked-accounts/:id/recovery-link')
  sendRecoveryLink(
    @Req() req: ReqShape,
    @Param('id') id: string,
  ): Promise<{ sent: true; id: string; recoverySentAt: string }> {
    return this.service.sendRecoveryLink(this.extractActor(req), id);
  }
}
