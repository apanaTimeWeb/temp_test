// RESPONSIBILITY: Query & Command controllers for manager security settings (Rule 48).
// FLOW: HTTP request -> ManagerSettingsSecurityCommandController -> ManagerSettingsSecurityService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Query, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerSettingsSecurityListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security-rag.mapper.js';
import { MANAGER_SECURITY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-constants/manager-settings-security.constants.js';
import {
  ManagerSettingsSecurityQueryDto,
  UpdateManagerSecurityPolicyDto,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';
import { ManagerSettingsSecurityService } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSettingsSecurityOverviewDomain } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';

@ApiTags('Manager Settings - Security')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/settings/security')
export class ManagerSettingsSecurityCommandController {
  constructor(private readonly service: ManagerSettingsSecurityService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update manager security policy preferences (MFA, session timeout)' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateSecurityPolicy(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: UpdateManagerSecurityPolicyDto,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain>> {
    return this.service.updateSecurityPolicy(libraryId, dto);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch('password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Change authenticated Manager password and clear temporary password flag' })
  changePassword(
    @Req() req: { user?: { actorId?: string; sub?: string } },
    @Body() body: unknown,
  ): Promise<ApiSuccess<{ updated: boolean; mustChangePassword: boolean }>> {
    const userId = req.user?.actorId ?? req.user?.sub;
    return this.service.changePassword(userId, body);
  }
}
