// RESPONSIBILITY: Query controller for admin security policy & fraud alerts (Rule 48).
// FLOW: HTTP request -> AdminSettingsSecurityQueryController -> AdminSettingsSecurityService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminSettingsSecurityListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security-rag.mapper.js';
import { ADMIN_SETTINGS_SECURITY_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security.constants.js';
import {
  AdminSettingsSecurityListQueryDto,
  AdminSettingsSecurityPolicyQueryDto,
  AdminSettingsSecurityPolicyResponseDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-dto/admin-settings-security.dto.js';
import { AdminSettingsSecurityService } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-services/admin-settings-security.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityPolicyDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';

@ApiTags('Admin Settings - Security')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/settings/security')
export class AdminSettingsSecurityQueryController {
  constructor(private readonly service: AdminSettingsSecurityService) {}

  @Get('policy')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'Get tenant security policy' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsSecurityPolicyResponseDto })
  @ApiQuery({ name: 'format', required: false })
  async getPolicy(
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminSettingsSecurityPolicyQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityPolicyDomain> | unknown> {
    const res = await this.service.getPolicy(libraryId);
    if (query?.format === 'rag') {
      return mapAdminSettingsSecurityListToRag([res.data]);
    }
    return res;
  }

  @Get('fraud-alerts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'List fraud alerts and critical audit events' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listFraudAlerts(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminSettingsSecurityListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityFraudAlertDomain[]>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    return this.service.listFraudAlerts(libraryId, authorizedBranchId, query);
  }
}
