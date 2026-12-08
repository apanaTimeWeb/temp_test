// RESPONSIBILITY: Query controller for admin profile settings (Rule 48, Rule 116).
// FLOW: GET /api/v1/admin/settings/profile -> AdminSettingsProfileQueryController -> Service
import { Controller, Get, Headers, HttpCode, HttpStatus, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SETTINGS_PROFILE_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';
import { AdminSettingsProfileResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-response.dto.js';
import { AdminSettingsProfileService } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-services/admin-settings-profile.service.js';

@ApiTags('Admin Settings - Profile')
@Controller('api/v1/admin/settings/profile')
export class AdminSettingsProfileQueryController {
  constructor(private readonly service: AdminSettingsProfileService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'Get admin library profile and SaaS subscription metadata' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Tenant library UUID' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsProfileResponseDto })
  getProfile(@Headers('x-library-id') gymId?: string): Promise<ApiSuccess<AdminSettingsProfileResponseDto>> {
    return this.service.getProfile(gymId);
  }
}
