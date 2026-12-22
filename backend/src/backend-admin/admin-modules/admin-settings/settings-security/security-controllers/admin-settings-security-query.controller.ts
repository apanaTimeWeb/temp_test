// RESPONSIBILITY: Query controller for admin security policy, fraud alerts, sessions, failed logins, users, and events (Rule 48, 116).
// FLOW: HTTP request -> AdminSettingsSecurityQueryController -> AdminSettingsSecurityService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminSettingsSecurityListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security-rag.mapper.js';
import { ADMIN_SETTINGS_SECURITY_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security.constants.js';
import {
  AdminSettingsSecurityEventsQueryDto,
  AdminSettingsSecurityListQueryDto,
  AdminSettingsSecurityPolicyQueryDto,
  AdminSettingsSecurityPolicyResponseDto,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-dto/admin-settings-security.dto.js';
import { AdminSettingsSecurityService } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-services/admin-settings-security.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminSettingsSecurityEventDomain,
  AdminSettingsSecurityFailedLoginDomain,
  AdminSettingsSecurityFraudAlertDomain,
  AdminSettingsSecurityManagedUserDomain,
  AdminSettingsSecurityPolicyDomain,
  AdminSettingsSecuritySessionDomain,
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
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant library UUID header override' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsSecurityPolicyResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid libraryId UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getPolicy(
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminSettingsSecurityPolicyQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityPolicyDomain> | unknown> {
    const res = await this.service.getPolicy(libraryId);
    if (query?.format === 'rag') {
      return mapAdminSettingsSecurityListToRag(res);
    }
    return res;
  }

  @Get('fraud-alerts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'List fraud alerts and critical audit events' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant library UUID header override' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Fraud alerts listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid tenant or pagination parameters' })
  listFraudAlerts(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query?: AdminSettingsSecurityListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityFraudAlertDomain[]>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query?.branchId);
    return this.service.listFraudAlerts(libraryId, authorizedBranchId, query);
  }

  @Get('sessions')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'List active staff/admin sessions scoped to tenant' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant library UUID header override' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active sessions listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid tenant or pagination parameters' })
  listSessions(
    @AdminTenantId() libraryId?: string,
    @Req() req?: { user?: { sessionId?: unknown; sid?: unknown } },
    @Query() query?: AdminSettingsSecurityListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecuritySessionDomain[]>> {
    const rawSid = req?.user?.sessionId ?? req?.user?.sid;
    const currentSessionId = typeof rawSid === 'string' ? rawSid : undefined;
    return this.service.listSessions(libraryId, currentSessionId, query);
  }

  @Get('failed-logins')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'List failed login attempts scoped to tenant' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant library UUID header override' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Failed login attempts listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid tenant or pagination parameters' })
  listFailedLogins(
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminSettingsSecurityListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityFailedLoginDomain[]>> {
    return this.service.listFailedLogins(libraryId, query);
  }

  @Get('users')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'List tenant staff accounts with lock status' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant library UUID header override' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Managed tenant users listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid tenant or pagination parameters' })
  listManagedUsers(
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminSettingsSecurityListQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityManagedUserDomain[]>> {
    return this.service.listManagedUsers(libraryId, query);
  }

  @Get('events')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_SECURITY_RATE_TIER)
  @ApiOperation({ summary: 'List security audit events for tenant' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant library UUID header override' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Security events listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid tenant or filter parameters' })
  listEvents(
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminSettingsSecurityEventsQueryDto,
  ): Promise<ApiSuccess<AdminSettingsSecurityEventDomain[]>> {
    return this.service.listEvents(libraryId, query);
  }
}
