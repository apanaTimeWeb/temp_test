// RESPONSIBILITY: Controller exposing real TOTP MFA status, setup, verify, and disable routes for admins (AD-U05-B01).
// FLOW: HTTP request -> AdminSettingsSecurityMfaController -> AdminSettingsSecurityMfaService -> ApiSuccess<T>

import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { SkipIdempotencyPayloadStorage } from '@/backend-admin/admin-core/admin-decorators/admin-skip-idempotency-payload-storage.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminCoreIdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_SETTINGS_SECURITY_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security.constants.js';
import { AdminSettingsSecurityMfaCodeDto } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-dto/admin-settings-security-mfa.dto.js';
import {
  AdminSettingsSecurityMfaService,
  type AdminSettingsMfaSetupResult,
  type AdminSettingsMfaStatusResult,
  type AdminSettingsMfaToggleResult,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-services/admin-settings-security-mfa.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

interface AuthenticatedMfaRequest {
  readonly tenantContext?: { readonly actorId?: string };
  readonly user?: { readonly actorId?: string; readonly sub?: string; readonly role?: string; readonly roles?: string[] };
}

function extractActor(req?: AuthenticatedMfaRequest): { actorId?: string; actorRole: string } {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    actorRole: req?.user?.role ?? req?.user?.roles?.[0] ?? AdminRole.ADMIN,
  };
}

@ApiTags('Admin Settings - Security MFA')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/settings/security/mfa')
export class AdminSettingsSecurityMfaController {
  constructor(private readonly mfaService: AdminSettingsSecurityMfaService) {}

  @Get('status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'Get MFA enrollment status and encryption key readiness for current admin' })
  @ApiResponse({ status: HttpStatus.OK, description: 'MFA status returned' })
  getStatus(@Req() req?: AuthenticatedMfaRequest): Promise<ApiSuccess<AdminSettingsMfaStatusResult>> {
    return this.mfaService.getStatus(extractActor(req).actorId);
  }

  @Post('setup')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(AdminCoreIdempotencyInterceptor)
  @SkipIdempotencyPayloadStorage()
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key' })
  @ApiOperation({ summary: 'Generate a pending encrypted TOTP secret for authenticator enrollment' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Pending MFA secret created' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'MFA already enabled' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'MFA encryption key missing or invalid' })
  setup(@Req() req?: AuthenticatedMfaRequest): Promise<ApiSuccess<AdminSettingsMfaSetupResult>> {
    return this.mfaService.setup(extractActor(req).actorId);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(AdminCoreIdempotencyInterceptor)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key' })
  @ApiOperation({ summary: 'Verify 6-digit TOTP code and enable MFA for current admin' })
  @ApiResponse({ status: HttpStatus.OK, description: 'MFA enabled' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid TOTP code' })
  verify(
    @AdminTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedMfaRequest | undefined,
    @Body() body: AdminSettingsSecurityMfaCodeDto,
  ): Promise<ApiSuccess<AdminSettingsMfaToggleResult>> {
    const actor = extractActor(req);
    return this.mfaService.verifyAndEnable(actor.actorId, body?.code, libraryId, actor.actorRole);
  }

  @Post('disable')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(AdminCoreIdempotencyInterceptor)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key' })
  @ApiOperation({ summary: 'Verify 6-digit TOTP code and disable MFA for current admin' })
  @ApiResponse({ status: HttpStatus.OK, description: 'MFA disabled' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid TOTP code' })
  disable(
    @AdminTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedMfaRequest | undefined,
    @Body() body: AdminSettingsSecurityMfaCodeDto,
  ): Promise<ApiSuccess<AdminSettingsMfaToggleResult>> {
    const actor = extractActor(req);
    return this.mfaService.disable(actor.actorId, body?.code, libraryId, actor.actorRole);
  }
}
