// RESPONSIBILITY: Command controller for admin security policy mutations (Rule 48).
import { Body, Controller, Headers, HttpCode, HttpStatus, Put, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_SETTINGS_SECURITY_RATE_TIER } from '../security-constants/admin-settings-security.constants.ts';
import type { AdminSettingsSecurityPolicyDomain } from '../security-domain/admin-settings-security.domain.ts';
import {
  AdminSettingsSecurityPolicyResponseDto,
  AdminSettingsSecurityPolicyUpsertDto,
} from '../security-dto/admin-settings-security.dto.ts';
import { AdminSettingsSecurityService } from '../security-services/admin-settings-security.service.ts';

@ApiTags('Admin Settings - Security')
@Controller('api/v1/admin/settings/security')
export class AdminSettingsSecurityCommandController {
  constructor(private readonly service: AdminSettingsSecurityService) {}

  @Put('policy')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'Update tenant security policy' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsSecurityPolicyResponseDto })
  upsertPolicy(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminSettingsSecurityPolicyUpsertDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityPolicyDomain>> {
    return this.service.upsertPolicy(gymId, body);
  }
}
