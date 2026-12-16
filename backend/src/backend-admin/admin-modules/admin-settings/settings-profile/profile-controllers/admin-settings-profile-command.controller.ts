// RESPONSIBILITY: Command controller for admin profile settings mutations (Rule 48, Rule 116).
// FLOW: HTTP request -> AdminSettingsProfileCommandController -> AdminSettingsProfileService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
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
  AdminSettingsProfileUpdateRequestDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-update-request.dto.js';
import { AdminSettingsProfileService } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-services/admin-settings-profile.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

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
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Tenant library UUID' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsProfileResponseDto })
  updateProfile(
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminSettingsProfileUpdateRequestDto,
  ): Promise<ApiSuccess<AdminSettingsProfileResponseDto>> {
    return this.service.updateProfile(libraryId, body);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Patch('password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'Change authenticated admin password (clears temporary password flag)' })
  changePassword(
    @Req() req: { user?: { actorId?: string; sub?: string } },
    @Body() body: AdminSettingsProfileChangePasswordDto,
  ): Promise<ApiSuccess<{ updated: boolean; mustChangePassword: boolean }>> {
    const userId = req.user?.actorId ?? req.user?.sub;
    return this.service.changePassword(userId, body);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'Revoke a specific session owned by the authenticated admin account' })
  @ApiParam({ name: 'sessionId', format: 'uuid' })
  revokeSession(
    @Req() req: { user?: { actorId?: string; sub?: string } },
    @Param('sessionId') sessionId: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    const userId = req.user?.actorId ?? req.user?.sub;
    return this.service.revokeSession(userId, sessionId);
  }
}
