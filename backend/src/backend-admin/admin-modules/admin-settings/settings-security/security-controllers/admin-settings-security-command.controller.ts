// RESPONSIBILITY: Command controller for admin security policy, session revocation, and user lock mutations (Rule 48, 116).
// FLOW: HTTP request -> AdminSettingsSecurityCommandController -> AdminSettingsSecurityService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Put, Query, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_SETTINGS_SECURITY_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security.constants.js';
import {
  AdminSettingsSecurityPolicyResponseDto,
  AdminSettingsSecurityPolicyUpsertDto,
  AdminSettingsSecurityUpdateUserStatusDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-dto/admin-settings-security.dto.js';
import { AdminSettingsSecurityService } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-services/admin-settings-security.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminSettingsSecurityManagedUserDomain,
  AdminSettingsSecurityPolicyDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';
import type { AdminSettingsSecurityActor } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-types/admin-settings-security.types.js';

interface AuthenticatedSecurityRequest {
  readonly user?: {
    readonly actorId?: string;
    readonly sub?: string;
    readonly role?: string;
    readonly roles?: string[];
    readonly sessionId?: unknown;
    readonly sid?: unknown;
  };
}

function extractActor(req?: AuthenticatedSecurityRequest): AdminSettingsSecurityActor {
  return {
    actorId: req?.user?.actorId ?? req?.user?.sub,
    actorRole: req?.user?.role ?? req?.user?.roles?.[0] ?? AdminRole.ADMIN,
  };
}

@ApiTags('Admin Settings - Security')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/settings/security')
export class AdminSettingsSecurityCommandController {
  constructor(private readonly service: AdminSettingsSecurityService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Put('policy')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'Update tenant security policy' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsSecurityPolicyResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid security policy payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Security policy conflict' })
  upsertPolicy(
    @AdminTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedSecurityRequest | undefined,
    @Body() body: AdminSettingsSecurityPolicyUpsertDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityPolicyDomain>> {
    return this.service.upsertPolicy(libraryId, body, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete('sessions')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'Revoke all active sessions (except current when scope=other)' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active sessions revoked successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  revokeAllSessions(
    @AdminTenantId() libraryId: string | undefined,
    @Req() req?: AuthenticatedSecurityRequest,
    @Query('scope') scope?: string,
  ): Promise<ApiSuccess<{ revokedCount: number }>> {
    const rawSid = req?.user?.sessionId ?? req?.user?.sid;
    const exceptSessionId = scope === 'all' ? undefined : (typeof rawSid === 'string' ? rawSid : undefined);
    return this.service.revokeOtherSessions(libraryId, exceptSessionId, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'Revoke a specific active session' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiParam({ name: 'sessionId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Session revoked successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid sessionId UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Active session not found' })
  revokeSession(
    @AdminTenantId() libraryId: string | undefined,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Req() req?: AuthenticatedSecurityRequest,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.revokeSession(libraryId, sessionId, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch('users/:userId/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'Lock or unlock a tenant staff account' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiParam({ name: 'userId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'User account status updated successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid payload or self-lockout attempt' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'User account not found in tenant' })
  updateUserStatus(
    @AdminTenantId() libraryId: string | undefined,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Req() req?: AuthenticatedSecurityRequest,
    @Body() body?: AdminSettingsSecurityUpdateUserStatusDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityManagedUserDomain>> {
    return this.service.updateUserStatus(libraryId, userId, extractActor(req), body);
  }
}
