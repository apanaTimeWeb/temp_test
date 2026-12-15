// RESPONSIBILITY: Query & Command controllers for manager security settings (Rule 48).
// FLOW: HTTP request -> ManagerSettingsSecurityCommandController -> ManagerSettingsSecurityService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_SECURITY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-constants/manager-settings-security.constants.js';
import {
  ChangeManagerPasswordDto,
  UpdateManagerSecurityPolicyDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';
import { ManagerSettingsSecurityService } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSettingsSecurityOverviewDomain } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';

@ApiTags('Manager Settings - Security')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/settings/security')
export class ManagerSettingsSecurityCommandController {
  constructor(private readonly service: ManagerSettingsSecurityService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update manager security policy preferences (MFA, session timeout)' })
  updateSecurityPolicy(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: { user?: { actorId?: string; sub?: string; sessionId?: string } },
    @Body() dto: UpdateManagerSecurityPolicyDto,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    const userId = req.user?.actorId ?? req.user?.sub;
    return this.service.updateSecurityPolicy(libraryId, dto, userId, req.user?.sessionId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch('password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Change authenticated Manager password and clear temporary password flag' })
  changePassword(
    @Req() req: { user?: { actorId?: string; sub?: string } },
    @Body() dto: ChangeManagerPasswordDto,
  ): Promise<ApiSuccess<{ updated: boolean; mustChangePassword: boolean }>> {
    const userId = req.user?.actorId ?? req.user?.sub;
    return this.service.changePassword(userId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Revoke a specific active manager session in PostgreSQL' })
  revokeSession(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: { user?: { actorId?: string; sub?: string } },
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ): Promise<ApiSuccess<{ revokedSessionId: string }>> {
    const userId = req.user?.actorId ?? req.user?.sub;
    return this.service.revokeSession(libraryId, userId, sessionId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('sessions/revoke-others')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Terminate all active manager sessions except current session' })
  revokeOtherSessions(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: { user?: { actorId?: string; sub?: string; sessionId?: string } },
  ): Promise<ApiSuccess<{ revokedCount: number }>> {
    const userId = req.user?.actorId ?? req.user?.sub;
    return this.service.revokeOtherSessions(libraryId, userId, req.user?.sessionId);
  }
}
