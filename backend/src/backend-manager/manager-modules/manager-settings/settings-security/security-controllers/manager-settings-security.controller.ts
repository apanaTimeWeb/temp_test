// RESPONSIBILITY: Query & Command controllers for manager security settings (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { mapManagerSettingsSecurityListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_SECURITY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-constants/manager-settings-security.constants.js';
import type { ManagerSettingsSecurityOverviewDomain } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';
import {
  ManagerSettingsSecurityQueryDto,
  UpdateManagerSecurityPolicyDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';
import { ManagerSettingsSecurityService } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security.service.js';

@ApiTags('Manager Settings - Security')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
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
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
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
