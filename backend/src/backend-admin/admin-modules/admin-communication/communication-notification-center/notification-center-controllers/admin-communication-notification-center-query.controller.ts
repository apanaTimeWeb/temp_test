// RESPONSIBILITY: Thin query controller for persistent notification center with RAG projection.
// FLOW: HTTP request -> AdminCommunicationNotificationCenterQueryController -> service -> ApiSuccess / RAG

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import {
  AdminTenantId,
  AdminTenantScope,
  resolveAuthorizedBranchId,
  type AdminTenantContext,
} from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';

import { ADMIN_NOTIFICATION_CENTER_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';
import { AdminCommunicationNotificationCenterListQueryDto } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-dto/admin-communication-notification-center.dto.js';
import { mapAdminCommunicationNotificationCenterListToRag } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-mappers/admin-communication-notification-center-rag.mapper.js';
import { AdminCommunicationNotificationCenterService } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-services/admin-communication-notification-center.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationNotificationDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';

@ApiTags('Admin Communication - Notification Center')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:communication-notification-center')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/communication/notifications')
export class AdminCommunicationNotificationCenterQueryController {
  constructor(private readonly service: AdminCommunicationNotificationCenterService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'List persistent in-app notifications' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'highOnly', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'unreadOnly', required: false, enum: ['true', 'false'] })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated notifications returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async listNotifications(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query() query: AdminCommunicationNotificationCenterListQueryDto = new AdminCommunicationNotificationCenterListQueryDto(),
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    const res = await this.service.listNotifications(
      libraryId,
      authorizedBranchId,
      query.category,
      query.priority,
      query.unreadOnly,
      query.page,
      query.limit,
      query.search,
      query.highOnly,
      tenantContext?.actorId,
    );
    if (query.format === 'rag') {
      return mapAdminCommunicationNotificationCenterListToRag(res);
    }
    return res;
  }
}
