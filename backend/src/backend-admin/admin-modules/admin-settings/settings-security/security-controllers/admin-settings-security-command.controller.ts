// RESPONSIBILITY: Command controller for admin security policy mutations (Rule 48).
// FLOW: HTTP request -> AdminSettingsSecurityCommandController -> AdminSettingsSecurityService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Put, Query, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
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
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsSecurityPolicyResponseDto })
  upsertPolicy(
    @AdminTenantId() libraryId: string | undefined,
    @Req() req: { user?: { actorId?: string; sub?: string } } | undefined,
    @Body() body: AdminSettingsSecurityPolicyUpsertDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityPolicyDomain>> {
    const actorId = req?.user?.actorId ?? req?.user?.sub;
    return this.service.upsertPolicy(libraryId, body, actorId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete('sessions')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'Revoke all active sessions (except current when scope=other)' })
  @ApiHeader({ name: 'x-library-id', required: true })
  revokeAllSessions(
    @AdminTenantId() libraryId: string | undefined,
    @Req() req?: { user?: { sessionId?: unknown; sid?: unknown; actorId?: string; sub?: string } },
    @Query('scope') scope?: string,
  ): Promise<ApiSuccess<{ revokedCount: number }>> {
    const rawSid = req?.user?.sessionId ?? req?.user?.sid;
    const exceptSessionId = scope === 'all' ? undefined : (typeof rawSid === 'string' ? rawSid : undefined);
    const actorId = req?.user?.actorId ?? req?.user?.sub;
    return this.service.revokeOtherSessions(libraryId, exceptSessionId, actorId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'Revoke a specific active session' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'sessionId', format: 'uuid' })
  revokeSession(
    @AdminTenantId() libraryId: string | undefined,
    @Param('sessionId') sessionId: string,
    @Req() req?: { user?: { actorId?: string; sub?: string } },
  ): Promise<ApiSuccess<{ id: string }>> {
    const actorId = req?.user?.actorId ?? req?.user?.sub;
    return this.service.revokeSession(libraryId, sessionId, actorId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch('users/:userId/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'Lock or unlock a tenant staff account' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'userId', format: 'uuid' })
  updateUserStatus(
    @AdminTenantId() libraryId: string | undefined,
    @Param('userId') userId: string,
    @Req() req?: { user?: { actorId?: string; sub?: string } },
    @Body() body?: AdminSettingsSecurityUpdateUserStatusDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityManagedUserDomain>> {
    const actorId = req?.user?.actorId ?? req?.user?.sub;
    return this.service.updateUserStatus(libraryId, userId, actorId, body);
  }
}
