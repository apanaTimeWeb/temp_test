// RESPONSIBILITY: Query & Command controllers for manager security settings (Rule 48).
// FLOW: HTTP request -> ManagerSettingsSecurityQueryController -> ManagerSettingsSecurityService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerSettingsSecurityListToRag } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-mappers/manager-settings-security-rag.mapper.js';
import { MANAGER_SECURITY_RATE_TIERS } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-constants/manager-settings-security.constants.js';
import { ManagerSettingsSecurityQueryDto } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-dto/manager-settings-security.dto.js';
import { ManagerSettingsSecurityService } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSettingsSecurityOverviewDomain } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-domain/manager-settings-security.domain.js';

@ApiTags('Manager Settings - Security')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/settings/security')
export class ManagerSettingsSecurityQueryController {
  constructor(private readonly service: ManagerSettingsSecurityService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SECURITY_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get branch security policy and recent fraud/audit alerts' })
  async getSecurityOverview(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: { user?: { actorId?: string; sub?: string; sessionId?: string } },
    @Query() query: ManagerSettingsSecurityQueryDto,
  ): Promise<ApiSuccess<ManagerSettingsSecurityOverviewDomain | unknown>> {
    const actorUserId = req.user?.actorId ?? req.user?.sub;
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 50)));
    const page = Math.max(1, Number(query.page ?? 1));
    const offset = (page - 1) * limit;
    const result = await this.service.getSecurityOverview(
      libraryId,
      query.branchId,
      actorUserId,
      req.user?.sessionId,
      limit,
      offset,
    );
    if (query.format === 'rag') {
      return mapManagerSettingsSecurityListToRag(result) as ApiSuccess<unknown>;
    }
    return result;
  }
}
