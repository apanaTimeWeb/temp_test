// RESPONSIBILITY: Query controller for admin profile settings (Rule 48, Rule 116).
// FLOW: HTTP request -> AdminSettingsProfileQueryController -> AdminSettingsProfileService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminSettingsProfileListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile-rag.mapper.js';
import { ADMIN_SETTINGS_PROFILE_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';
import { AdminSettingsProfileResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-response.dto.js';
import { AdminSettingsProfileQueryDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-update-request.dto.js';
import { AdminSettingsProfileService } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-services/admin-settings-profile.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

@ApiTags('Admin Settings - Profile')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/settings/profile')
export class AdminSettingsProfileQueryController {
  constructor(private readonly service: AdminSettingsProfileService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'Get admin library profile and SaaS subscription metadata' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Tenant library UUID' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsProfileResponseDto })
  @ApiQuery({ name: 'format', required: false })
  async getProfile(
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminSettingsProfileQueryDto,
  ): Promise<ApiSuccess<AdminSettingsProfileResponseDto> | unknown> {
    const res = await this.service.getProfile(libraryId);
    if (query?.format === 'rag') {
      return mapAdminSettingsProfileListToRag([res.data]);
    }
    return res;
  }
}
