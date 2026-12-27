// RESPONSIBILITY: Thin command controller for manager security policy (ADMIN), self-service MFA, passwords, and session revocation.
// FLOW: HTTP mutation -> ManagerSettingsSecurityCommandController -> ManagerSettingsSecurityService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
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
  DisableManagerMfaDto,
  UpdateManagerSecurityPolicyDto,
  VerifyManagerMfaDto,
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
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:settings-security')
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
  @ApiOperation({ summary: 'Update organization-wide security policy (ADMIN only)' })
  updateSecurityPolicy(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateManagerSecurityPolicyDto,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    return this.service.updateSecurityPolicy(libraryId, dto, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @Post('mfa/setup')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Start self-service 2FA enrollment (returns secret once)' })
  setupMfa(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ secretKey: string; qrPayload: string }>> {
    return this.service.setupMfa(libraryId, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @Post('mfa/verify')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Verify RFC 6238 TOTP code and enable personal 2FA' })
  verifyMfa(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
    @Body() dto: VerifyManagerMfaDto,
  ): Promise<ApiSuccess<{ enabled: boolean; backupCodes: string[] }>> {
    return this.service.verifyMfa(libraryId, extractActor(req), dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @Post('mfa/disable')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Verify current TOTP code and disable personal 2FA' })
  disableMfa(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
    @Body() dto: DisableManagerMfaDto,
  ): Promise<ApiSuccess<{ enabled: boolean }>> {
    return this.service.disableMfa(libraryId, extractActor(req), dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @Patch('password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Change password and revoke other active sessions atomically' })
  changePassword(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
    @Body() dto: ChangeManagerPasswordDto,
  ): Promise<ApiSuccess<{ updated: boolean; mustChangePassword: boolean; revokedSessionsCount: number }>> {
    return this.service.changePassword(libraryId, extractActor(req), dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Revoke a specific remote active manager session' })
  revokeSession(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
    @Param('sessionId', new ParseUUIDPipe()) sessionId: string,
  ): Promise<ApiSuccess<{ revokedSessionId: string }>> {
    return this.service.revokeSession(libraryId, extractActor(req), sessionId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @Post('sessions/revoke-others')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Terminate all other active manager sessions safely' })
  revokeOtherSessions(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ revokedCount: number }>> {
    return this.service.revokeOtherSessions(libraryId, extractActor(req));
  }
}
