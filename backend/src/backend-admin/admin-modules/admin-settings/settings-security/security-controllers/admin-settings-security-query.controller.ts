// RESPONSIBILITY: Query controller for admin security policy & fraud alerts (Rule 48).
import { Controller, Get, Headers, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_SETTINGS_SECURITY_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security.constants.js';
import type {
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityPolicyDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';
import { AdminSettingsSecurityPolicyResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-dto/admin-settings-security.dto.js';
import { AdminSettingsSecurityService } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-services/admin-settings-security.service.js';

@ApiTags('Admin Settings - Security')
@Controller('api/v1/admin/settings/security')
export class AdminSettingsSecurityQueryController {
  constructor(private readonly service: AdminSettingsSecurityService) {}

  @Get('policy')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'Get tenant security policy' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsSecurityPolicyResponseDto })
  getPolicy(@Headers('x-library-id') gymId?: string): Promise<ApiSuccess<AdminSettingsSecurityPolicyDomain>> {
    return this.service.getPolicy(gymId);
  }

  @Get('fraud-alerts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'List fraud alerts and critical audit events' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listFraudAlerts(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminSettingsSecurityFraudAlertDomain[]>> {
    return this.service.listFraudAlerts(gymId, branchId);
  }
}
