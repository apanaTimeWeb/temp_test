// RESPONSIBILITY: Query & Command controllers for manager security settings (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_SECURITY_RATE_TIERS } from '../security-constants/manager-settings-security.constants.ts';
import type { ManagerSettingsSecurityOverviewDomain } from '../security-domain/manager-settings-security.domain.ts';
import {
  ManagerSettingsSecurityQueryDto,
  UpdateManagerSecurityPolicyDto,
} from '../security-dto/manager-settings-security.dto.ts';
import { ManagerSettingsSecurityService } from '../security-services/manager-settings-security.service.ts';

@ApiTags('Manager Settings - Security')
@Controller('api/v1/manager/settings/security')
export class ManagerSettingsSecurityQueryController {
  constructor(private readonly service: ManagerSettingsSecurityService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get branch security policy and recent fraud/audit alerts' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getSecurityOverview(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerSettingsSecurityQueryDto,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    return this.service.getSecurityOverview(gymId, query.branchId);
  }
}

@ApiTags('Manager Settings - Security')
@Controller('api/v1/manager/settings/security')
export class ManagerSettingsSecurityCommandController {
  constructor(private readonly service: ManagerSettingsSecurityService) {}

  @Patch()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update manager security policy preferences (MFA, session timeout)' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateSecurityPolicy(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: UpdateManagerSecurityPolicyDto,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    return this.service.updateSecurityPolicy(gymId, dto);
  }
}
