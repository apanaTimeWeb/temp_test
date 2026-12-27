// RESPONSIBILITY: Command controller for admin profile settings mutations (Rule 48, Rule 116).
// FLOW: HTTP request -> AdminSettingsProfileCommandController -> AdminSettingsProfileService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { ADMIN_SETTINGS_PROFILE_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';
import { AdminSettingsProfileResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-response.dto.js';
import {
  AdminSettingsProfileChangePasswordDto,
  AdminSettingsProfileUpdateAccountDto,
  AdminSettingsProfileUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-update-request.dto.js';
import { AdminSettingsProfileService } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-services/admin-settings-profile.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminSettingsProfileSignedInAccountDomain } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';
import type { AdminSettingsProfileActor } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-types/admin-settings-profile.types.js';

interface AuthenticatedProfileRequest {
  readonly user?: {
    readonly actorId?: string;
    readonly sub?: string;
    readonly role?: string;
    readonly roles?: string[];
    readonly sessionId?: unknown;
    readonly sid?: unknown;
  };
}

function extractActor(req?: AuthenticatedProfileRequest): AdminSettingsProfileActor {
  const actorId = req?.user?.actorId ?? req?.user?.sub;
  const actorRole = req?.user?.role ?? req?.user?.roles?.[0] ?? AdminRole.ADMIN;
  const rawSid = req?.user?.sessionId ?? req?.user?.sid;
  const sessionId = typeof rawSid === 'string' ? rawSid : undefined;
  return { actorId, actorRole, sessionId };
}

@ApiTags('Admin Settings - Profile')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/settings/profile')
export class AdminSettingsProfileCommandController {
  constructor(private readonly service: AdminSettingsProfileService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'Update admin library profile settings' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsProfileResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid profile update payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Profile settings conflict' })
  updateProfile(
    @AdminTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedProfileRequest,
    @Body() body: AdminSettingsProfileUpdateRequestDto,
  ): Promise<ApiSuccess<AdminSettingsProfileResponseDto>> {
    return this.service.updateProfile(libraryId, body, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch('account')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'Update signed-in admin personal account display name' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Personal account display name updated' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid displayName payload' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  updateAccount(
    @AdminTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedProfileRequest,
    @Body() body: AdminSettingsProfileUpdateAccountDto,
  ): Promise<ApiSuccess<AdminSettingsProfileSignedInAccountDomain>> {
    return this.service.updateAccount(extractActor(req), body, libraryId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch('password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'Change authenticated admin password (clears temporary password flag)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Password updated successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid password payload or incorrect current password' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  changePassword(
    @AdminTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedProfileRequest,
    @Body() body: AdminSettingsProfileChangePasswordDto,
  ): Promise<ApiSuccess<{ updated: boolean; mustChangePassword: boolean }>> {
    return this.service.changePassword(extractActor(req), body, libraryId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'Revoke a specific session owned by the authenticated admin account' })
  @ApiParam({ name: 'sessionId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Session revoked successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid sessionId UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Active session not found' })
  revokeSession(
    @AdminTenantId() libraryId: string | undefined,
    @Req() req: AuthenticatedProfileRequest,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.revokeSession(extractActor(req), sessionId, libraryId);
  }
}
