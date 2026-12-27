// RESPONSIBILITY: Query controller for admin profile settings (Rule 48, Rule 116).
// FLOW: HTTP request -> AdminSettingsProfileQueryController -> AdminSettingsProfileService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminSettingsProfileListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile-rag.mapper.js';
import { ADMIN_SETTINGS_PROFILE_RATE_TIER } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';
import { AdminSettingsProfileResponseDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-response.dto.js';
import { AdminSettingsProfileQueryDto } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-dto/admin-settings-profile-update-request.dto.js';
import { AdminSettingsProfileService } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-services/admin-settings-profile.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminSettingsProfileLoginHistoryDomain,
  AdminSettingsProfileSessionDomain,
  AdminSettingsProfileSubscriptionDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-domain/admin-settings-profile.domain.js';

@ApiTags('Admin Settings - Profile')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/settings/profile')
export class AdminSettingsProfileQueryController {
  constructor(private readonly service: AdminSettingsProfileService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'Get admin library profile and SaaS subscription metadata' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, type: AdminSettingsProfileResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid library UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getProfile(
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminSettingsProfileQueryDto,
    @Req() req?: { user?: { actorId?: string; sub?: string; role?: string; roles?: string[] } },
  ): Promise<ApiSuccess<AdminSettingsProfileResponseDto> | unknown> {
    const actorId = req?.user?.actorId ?? req?.user?.sub;
    const actorRole = req?.user?.role ?? req?.user?.roles?.[0];
    const res = await this.service.getProfile(libraryId, actorId ? { actorId, actorRole } : undefined);
    if (query?.format === 'rag') {
      return mapAdminSettingsProfileListToRag(res);
    }
    return res;
  }

  @Get('sessions')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'List active sessions for the authenticated admin account' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active sessions listed successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  listSessions(
    @Req() req?: { user?: { actorId?: string; sub?: string; sessionId?: unknown; sid?: unknown } },
  ): Promise<ApiSuccess<AdminSettingsProfileSessionDomain[]>> {
    const userId = req?.user?.actorId ?? req?.user?.sub;
    const rawSid = req?.user?.sessionId ?? req?.user?.sid;
    const currentSessionId = typeof rawSid === 'string' ? rawSid : undefined;
    return this.service.listSessions(userId, currentSessionId);
  }

  @Get('history')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'List login history for the authenticated admin account' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Login history listed successfully' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  listLoginHistory(
    @Req() req?: { user?: { actorId?: string; sub?: string } },
  ): Promise<ApiSuccess<AdminSettingsProfileLoginHistoryDomain[]>> {
    const userId = req?.user?.actorId ?? req?.user?.sub;
    return this.service.listLoginHistory(userId);
  }

  @Get('subscription')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_SETTINGS_PROFILE_RATE_TIER)
  @ApiOperation({ summary: 'Get active SaaS subscription and real tenant quota usage' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Subscription summary retrieved successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid library UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid authenticated actor' })
  getSubscription(@AdminTenantId() libraryId?: string): Promise<ApiSuccess<AdminSettingsProfileSubscriptionDomain>> {
    return this.service.getSubscription(libraryId);
  }
}
