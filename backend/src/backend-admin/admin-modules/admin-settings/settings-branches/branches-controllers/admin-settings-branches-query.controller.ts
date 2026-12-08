// RESPONSIBILITY: Query controller for admin branch settings (Rule 48, Rule 116).
import { Controller, Get, Headers, HttpCode, HttpStatus, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_SETTINGS_BRANCHES_RATE_TIER } from '../branches-constants/admin-settings-branches.constants.ts';
import { AdminSettingsBranchResponseDto } from '../branches-dto/admin-settings-branches.dto.ts';
import { AdminSettingsBranchesService } from '../branches-services/admin-settings-branches.service.ts';

@ApiTags('Admin Settings - Branches')
@Controller('api/v1/admin/settings/branches')
export class AdminSettingsBranchesQueryController {
  constructor(private readonly service: AdminSettingsBranchesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_BRANCHES_RATE_TIER)
  @ApiOperation({ summary: 'List branch operational settings for tenant' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Tenant library UUID' })
  @ApiResponse({ status: HttpStatus.OK, type: [AdminSettingsBranchResponseDto] })
  listBranches(@Headers('x-library-id') gymId?: string): Promise<ApiSuccess<AdminSettingsBranchResponseDto[]>> {
    return this.service.listBranches(gymId);
  }
}
