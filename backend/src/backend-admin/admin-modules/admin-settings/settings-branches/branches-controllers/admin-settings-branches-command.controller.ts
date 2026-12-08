// RESPONSIBILITY: Command controller for admin branch settings mutations (Rule 48, Rule 116).
import { Body, Controller, Headers, HttpCode, HttpStatus, Param, Put, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SETTINGS_BRANCHES_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-constants/admin-settings-branches.constants.js';
import {
  AdminSettingsBranchResponseDto,
  AdminSettingsBranchUpsertRequestDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-dto/admin-settings-branches.dto.js';
import { AdminSettingsBranchesService } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-services/admin-settings-branches.service.js';

@ApiTags('Admin Settings - Branches')
@Controller('api/v1/admin/settings/branches')
export class AdminSettingsBranchesCommandController {
  constructor(private readonly service: AdminSettingsBranchesService) {}

  @Put(':branchId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_BRANCHES_RATE_TIER)
  @ApiOperation({ summary: 'Update operational settings for a specific branch' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Tenant library UUID' })
  @ApiParam({ name: 'branchId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsBranchResponseDto })
  upsertBranch(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('branchId') branchId: string,
    @Body() body: AdminSettingsBranchUpsertRequestDto,
  ): Promise<ApiSuccess<AdminSettingsBranchResponseDto>> {
    return this.service.upsertBranch(gymId, branchId, body);
  }
}
