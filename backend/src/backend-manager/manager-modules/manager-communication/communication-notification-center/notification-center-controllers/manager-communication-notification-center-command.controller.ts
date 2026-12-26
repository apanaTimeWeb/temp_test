// RESPONSIBILITY: Thin command controller for manager notification center with verified actor context and idempotency (Rule 48, 103).
// FLOW: HTTP command -> ManagerCommunicationNotificationCenterCommandController -> ManagerCommunicationNotificationCenterService -> ApiResponse envelope

import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  SetMetadata,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { MANAGER_NOTIFICATION_CENTER_RATE_TIERS } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';
import {
  CreateManagerNotificationDto,
  ManagerNotificationCenterQueryDto,
  MarkManagerNotificationReadDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-dto/manager-communication-notification-center.dto.js';
import { ManagerCommunicationNotificationCenterService } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-services/manager-communication-notification-center.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';
import type {
  ManagerNotificationActorContext,
  ManagerNotificationClearAllResult,
  ManagerNotificationDismissResult,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-types/manager-communication-notification-center.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerNotificationActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Communication - Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:communication-notification-center')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/communication/notifications')
export class ManagerCommunicationNotificationCenterCommandController {
  constructor(private readonly service: ManagerCommunicationNotificationCenterService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Send and persist a manager/member notification' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Notification created envelope' })
  sendNotification(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerNotificationDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerNotificationDomain>> {
    return this.service.sendNotification(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark a notification as read or unread for the current user' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification read status updated envelope' })
  markRead(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: MarkManagerNotificationReadDto | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerNotificationDomain>> {
    return this.service.markRead(libraryId, id, extractVerifiedActor(req), body?.isRead ?? true);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('clear-all')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Mark all branch notifications as read' })
  @ApiResponse({ status: HttpStatus.OK, description: 'All unread notifications marked read envelope' })
  clearAll(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerNotificationCenterQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerNotificationClearAllResult>> {
    return this.service.clearAll(libraryId, query.branchId, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_NOTIFICATION_CENTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Dismiss (soft-delete) a notification' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification dismissed envelope' })
  dismissNotification(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerNotificationDismissResult>> {
    return this.service.dismissNotification(libraryId, id, extractVerifiedActor(req));
  }
}
