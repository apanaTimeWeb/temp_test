// RESPONSIBILITY: Write-only CQRS Command controller for manager navigation read receipts with IdempotencyInterceptor (Rules 2, 48, 75, 83, 103).
// FLOW: HTTP PATCH/POST -> JwtAuthGuard/RolesGuard/IdempotencyInterceptor -> ManagerNavigationShellCommandController -> ManagerNavigationShellService -> ApiSuccess

import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedBranchId } from '@/backend-manager/manager-core/manager-decorators/manager-branch-id.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerNavigationShellService } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.js';

import type { ManagerNavigationRequestContext } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-domain/manager-navigation-shell.domain.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';

@ApiTags('Manager Navigation - Shell')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/navigation')
export class ManagerNavigationShellCommandController {
  constructor(private readonly service: ManagerNavigationShellService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @Patch('notifications/:id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a header notification as read for the active user' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification marked as read' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid tenant/actor context' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notification not found or dismissed in scope' })
  markNotificationRead(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: ManagerNavigationRequestContext,
  ): Promise<ApiSuccess<{ id: string }>> {
    const scopedBranchId = resolveVerifiedBranchId(req);
    const actorId = req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub;
    return this.service.markNotificationRead(libraryId, id, scopedBranchId, req.requestId, actorId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @Post('notifications/clear-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all header notifications as read for the active library and branch' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'All unread notifications marked as read' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid tenant/actor context' })
  markAllNotificationsRead(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerNavigationRequestContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<{ cleared: boolean; updatedCount: number }>> {
    const scopedBranchId = resolveVerifiedBranchId(req, branchId);
    const actorId = req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub;
    return this.service.markAllNotificationsRead(libraryId, scopedBranchId, req.requestId, actorId);
  }
}
