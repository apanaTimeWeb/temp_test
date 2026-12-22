// RESPONSIBILITY: HTTP boundary of security-active-sessions: serves DELETE /:sessionId and POST /revoke-all; verifies actor via guards and delegates to service (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityActiveSessionsCommandController -> SuperadminSecurityActiveSessionsService -> SuperadminResponseInterceptor

import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Post,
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

import { SuperadminSecurityActiveSessionsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';

import type { ActiveSessionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-types/superadmin-security-active-sessions-record.types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-active-sessions')
@Controller(['superadmin/security/active-sessions', 'api/v1/superadmin/security/active-sessions'])
export class SuperadminSecurityActiveSessionsCommandController {
  constructor(private readonly service: SuperadminSecurityActiveSessionsService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'POST revoke all security-active-sessions' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional UUID v4 idempotency key.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'All active sessions revoked.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency conflict.' })
  @HttpCode(HttpStatus.OK)
  @Post('revoke-all')
  revokeAll(@Req() req: ReqShape): Promise<{ revokedCount: number }> {
    return this.service.revokeAll(this.extractActor(req));
  }

  @ApiOperation({ summary: 'DELETE security-active-sessions (:sessionId)' })
  @ApiParam({ name: 'sessionId', description: 'Target active session identifier.' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional UUID v4 idempotency key.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active session revoked.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid sessionId.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Active session not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency or state conflict.' })
  @Delete(':sessionId')
  revoke(@Req() req: ReqShape, @Param('sessionId') sessionId: string): Promise<ActiveSessionRecord> {
    return this.service.revoke(this.extractActor(req), sessionId);
  }
}
