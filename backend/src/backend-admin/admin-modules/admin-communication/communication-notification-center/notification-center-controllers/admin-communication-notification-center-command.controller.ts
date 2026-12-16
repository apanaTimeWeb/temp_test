// RESPONSIBILITY: Query & command controllers for persistent notification center (Rule 48).
// FLOW: HTTP request -> AdminCommunicationNotificationCenterCommandController -> AdminCommunicationNotificationCenterService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_NOTIFICATION_CENTER_RATE_TIER } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-constants/admin-communication-notification-center.constants.js';
import { AdminCommunicationNotificationCreateDto } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-dto/admin-communication-notification-center.dto.js';
import { AdminCommunicationNotificationCenterService } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-services/admin-communication-notification-center.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminCommunicationNotificationDomain } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';

@ApiTags('Admin Communication - Notification Center')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/communication/notifications')
export class AdminCommunicationNotificationCenterCommandController {
  constructor(private readonly service: AdminCommunicationNotificationCenterService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Create a persistent notification item' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createNotification(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminCommunicationNotificationCreateDto,
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createNotification(libraryId, scopedBody);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Patch('mark-all-read')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Mark all unread notifications as read' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  markAllRead(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<{ updatedCount: number }>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, branchId);
    return this.service.markAllRead(libraryId, authorizedBranchId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Mark a single notification as read' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  markRead(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<AdminCommunicationNotificationDomain>> {
    return this.service.markRead(libraryId, id, tenantContext?.branchId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_NOTIFICATION_CENTER_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete/dismiss a single notification' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  dismissNotification(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ deleted: true; id: string }>> {
    return this.service.dismissNotification(libraryId, id, tenantContext?.branchId);
  }
}
