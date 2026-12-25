// RESPONSIBILITY: Thin command controller for notification center with JWT/RBAC and idempotency.
// FLOW: HTTP request -> AdminCommunicationNotificationCenterCommandController -> service -> ApiSuccess

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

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
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_NOTIFICATION_CENTER_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';
import {
  AdminCommunicationNotificationCreateDto,
  AdminNotificationMarkAllReadQueryDto,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-dto/admin-communication-notification-center.dto.js';
import { AdminCommunicationNotificationCenterService } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-services/admin-communication-notification-center.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationNotificationDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';

@ApiTags('Admin Communication - Notification Center')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:communication-notification-center')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/communication/notifications')
export class AdminCommunicationNotificationCenterCommandController {
  constructor(private readonly service: AdminCommunicationNotificationCenterService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Create a persistent notification item' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Notification created successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error or unsafe actionLink' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Referenced branch not found in library' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  createNotification(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminCommunicationNotificationCreateDto,
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createNotification(libraryId, scopedBody, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Patch('mark-all-read')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Mark all unread notifications as read' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Unread notifications marked as read' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid branchId' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  markAllRead(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Query() query: AdminNotificationMarkAllReadQueryDto = new AdminNotificationMarkAllReadQueryDto(),
  ): Promise<ApiSuccess<{ updatedCount: number }>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, query.branchId);
    return this.service.markAllRead(libraryId, authorizedBranchId, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Mark a single notification as read' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification marked as read' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notification not found' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  markRead(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    return this.service.markRead(libraryId, id, tenantContext?.branchId, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Patch(':id/unread')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Mark a single notification as unread' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for safe retries' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification marked as unread' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notification not found' })
  markUnread(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    return this.service.markUnread(libraryId, id, tenantContext?.branchId, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete/dismiss a single notification (naturally idempotent)' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification dismissed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notification not found' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  dismissNotification(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ deleted: true; id: string }>> {
    return this.service.dismissNotification(libraryId, id, tenantContext?.branchId, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }
}
