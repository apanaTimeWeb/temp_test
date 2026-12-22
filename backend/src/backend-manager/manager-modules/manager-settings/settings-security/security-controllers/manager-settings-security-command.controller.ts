// RESPONSIBILITY: Thin command controller for manager security settings with verified actor and idempotency (Rule 48).
// FLOW: HTTP mutation -> ManagerSettingsSecurityCommandController -> ManagerSettingsSecurityService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { MANAGER_SECURITY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-constants/manager-settings-security.constants.js';
import {
  ChangeManagerPasswordDto,
  UpdateManagerSecurityPolicyDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';
import { ManagerSettingsSecurityService } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSettingsSecurityOverviewDomain } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';
import type { ManagerSecurityActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-types/manager-settings-security.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; sessionId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractActor(req: AuthenticatedRequest): ManagerSecurityActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    sessionId: req.user?.sessionId,
    requestId: req.requestId,
  };
}

@ApiTags('Manager Settings - Security')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/settings/security')
export class ManagerSettingsSecurityCommandController {
  constructor(private readonly service: ManagerSettingsSecurityService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Roles(ManagerRole.ADMIN)
  @Patch()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update library-wide security policy preferences (ADMIN only; MFA, session timeout)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Updated security overview envelope' })
  updateSecurityPolicy(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateManagerSecurityPolicyDto,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    return this.service.updateSecurityPolicy(libraryId, dto, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch('password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Change authenticated Manager password and clear temporary password flag' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Password updated envelope' })
  changePassword(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
    @Body() dto: ChangeManagerPasswordDto,
  ): Promise<ApiSuccess<{ updated: boolean; mustChangePassword: boolean }>> {
    return this.service.changePassword(libraryId, extractActor(req), dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Revoke a specific active manager session in PostgreSQL' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Revoked session id envelope' })
  revokeSession(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
    @Param('sessionId', new ParseUUIDPipe()) sessionId: string,
  ): Promise<ApiSuccess<{ revokedSessionId: string }>> {
    return this.service.revokeSession(libraryId, extractActor(req), sessionId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('sessions/revoke-others')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Terminate all active manager sessions except current session' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Revoked sessions count envelope' })
  revokeOtherSessions(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ revokedCount: number }>> {
    return this.service.revokeOtherSessions(libraryId, extractActor(req));
  }
}
