// RESPONSIBILITY: Command controller for admin profile settings mutations (Rule 48, Rule 116).
// FLOW: PATCH /api/v1/admin/settings/profile -> AdminSettingsProfileCommandController -> Service
import { Body, Controller, Headers, HttpCode, HttpStatus, Patch, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_SETTINGS_PROFILE_RATE_TIER } from '../profile-constants/admin-settings-profile.constants.ts';
import { AdminSettingsProfileResponseDto } from '../profile-dto/admin-settings-profile-response.dto.ts';
import { AdminSettingsProfileUpdateRequestDto } from '../profile-dto/admin-settings-profile-update-request.dto.ts';
import { AdminSettingsProfileService } from '../profile-services/admin-settings-profile.service.ts';

@ApiTags('Admin Settings - Profile')
@Controller('api/v1/admin/settings/profile')
export class AdminSettingsProfileCommandController {
  constructor(private readonly service: AdminSettingsProfileService) {}

  @Patch()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'Update admin library profile settings' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Tenant library UUID' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsProfileResponseDto })
  updateProfile(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminSettingsProfileUpdateRequestDto,
  ): Promise<ApiSuccess<AdminSettingsProfileResponseDto>> {
    return this.service.updateProfile(gymId, body);
  }
}
