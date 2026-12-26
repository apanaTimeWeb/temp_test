// RESPONSIBILITY: Thin manager navigation shell controller delegating to ManagerNavigationShellService with verified branch scope (Rules 2, 48, 75, 83).
// FLOW: HTTP request -> ManagerNavigationShellController -> ManagerNavigationShellService -> ApiSuccess

import {
  Controller,
  Get,
  Header,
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
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import {
  ManagerNavigationShellService,
  type ManagerNavigationNotificationItem,
  type ManagerNavigationProfileData,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PortalEntitlementSnapshot } from '@/core/feature-governance/core-feature-entitlement.types.js';

interface NavigationRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string };
  readonly requestId?: string;
}

// NOTE (U00-B02): Shell bootstrap endpoints (/notifications, /profile, /entitlements) intentionally omit
// CoreFeatureEntitlementGuard so locked/suspended/expired tenants can still fetch entitlements and render fallback UI.
@ApiTags('Manager Navigation - Shell')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/navigation')
export class ManagerNavigationShellController {
  constructor(private readonly service: ManagerNavigationShellService) {}

  @Get('notifications')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List header notifications scoped to the active manager library and branch' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'List of up to 20 recent notifications' })
  listNotifications(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: NavigationRequest,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<ManagerNavigationNotificationItem[]>> {
    const scopedBranchId = resolveVerifiedBranchId(req, branchId);
    const actorId = req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub;
    return this.service.listNotifications(libraryId, scopedBranchId, req.requestId, actorId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @Patch('notifications/:id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a header notification as read' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification marked as read' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notification not found in library/branch scope' })
  markNotificationRead(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: NavigationRequest,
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
  markAllNotificationsRead(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: NavigationRequest,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<{ cleared: boolean; updatedCount: number }>> {
    const scopedBranchId = resolveVerifiedBranchId(req, branchId);
    const actorId = req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub;
    return this.service.markAllNotificationsRead(libraryId, scopedBranchId, req.requestId, actorId);
  }

  @Get('profile')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get authenticated manager header profile and active branch label' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Authenticated manager header profile' })
  getHeaderProfile(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: NavigationRequest,
  ): Promise<ApiSuccess<ManagerNavigationProfileData>> {
    const actorId = req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub;
    const branchId = resolveVerifiedBranchId(req);
    return this.service.getHeaderProfile(libraryId, actorId, branchId, req.requestId);
  }

  @Get('entitlements')
  @Header('Cache-Control', 'no-store')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get active manager portal feature/submodule entitlements for sidebar and route gating' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Manager portal entitlements returned' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid tenant context' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Entitlement service unavailable' })
  getEntitlements(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: NavigationRequest,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<Omit<PortalEntitlementSnapshot, 'libraryId' | 'branchId'>>> {
    const scopedBranchId = resolveVerifiedBranchId(req, branchId);
    return this.service.getEntitlements(libraryId, scopedBranchId, req.requestId);
  }
}
