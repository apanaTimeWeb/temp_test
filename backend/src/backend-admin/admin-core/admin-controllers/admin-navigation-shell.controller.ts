// RESPONSIBILITY: Thin admin navigation shell controller delegating branch/notification lookups to AdminNavigationShellService (Rule 48, 75, 116).
// FLOW: HTTP request -> AdminNavigationShellController -> AdminNavigationShellService -> ApiSuccess

import { Controller, Get, Header, HttpCode, HttpStatus, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminNavigationShellService } from '@/backend-admin/admin-core/admin-services/admin-navigation-shell.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PortalEntitlementSnapshot } from '@/core/feature-governance/core-feature-entitlement.types.js';

@ApiTags('Admin Navigation - Shell')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/navigation')
export class AdminNavigationShellController {
  constructor(private readonly service: AdminNavigationShellService) {}

  @Get('branches')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List branches scoped to the signed-in admin for the shell branch switcher' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant assertion header; must match verified JWT libraryId (mismatch returns 403 AUTH.TENANT_CONTEXT.MISMATCH, invalid UUID returns 400 AUTH.INVALID_LIBRARY_ID)' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Branches listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid x-library-id header or query parameter' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Tenant context mismatch or insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  listBranches(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<unknown[]>> {
    return this.service.listBranches(libraryId, tenantContext, branchId);
  }

  @Get('notifications')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List header notifications for the signed-in admin shell' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant assertion header; must match verified JWT libraryId (mismatch returns 403 AUTH.TENANT_CONTEXT.MISMATCH, invalid UUID returns 400 AUTH.INVALID_LIBRARY_ID)' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notifications listed successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid x-library-id header or query parameter' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Tenant context mismatch or insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  listNotifications(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<unknown[]>> {
    return this.service.listNotifications(libraryId, tenantContext, branchId);
  }

  @Patch('notifications/mark-all-read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all header notifications as read' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant assertion header; must match verified JWT libraryId (mismatch returns 403 AUTH.TENANT_CONTEXT.MISMATCH, invalid UUID returns 400 AUTH.INVALID_LIBRARY_ID)' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notifications marked read' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid x-library-id header or query parameter' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Tenant context mismatch or insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  markAllNotificationsRead(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<{ updatedCount: number }>> {
    return this.service.markAllNotificationsRead(libraryId, tenantContext, branchId);
  }

  @Patch('notifications/:id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark one header notification as read' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant assertion header; must match verified JWT libraryId (mismatch returns 403 AUTH.TENANT_CONTEXT.MISMATCH, invalid UUID returns 400 AUTH.INVALID_LIBRARY_ID)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Notification marked read' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid notification id or x-library-id header' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Tenant context mismatch or insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Notification not found' })
  markNotificationRead(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Param('id') id?: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.markNotificationRead(libraryId, tenantContext, id);
  }

  @Get('entitlements')
  @Header('Cache-Control', 'no-store')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get active portal feature/submodule entitlements for sidebar and route gating' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant assertion header; must match verified JWT libraryId (mismatch returns 403 AUTH.TENANT_CONTEXT.MISMATCH, invalid UUID returns 400 AUTH.INVALID_LIBRARY_ID)' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiResponse({ status: HttpStatus.OK, description: 'Admin portal entitlements returned' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid x-library-id header or query parameter' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid tenant context' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Tenant context mismatch or insufficient role' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Entitlement service unavailable' })
  getEntitlements(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<Omit<PortalEntitlementSnapshot, 'libraryId' | 'branchId'>>> {
    return this.service.getEntitlements(libraryId, tenantContext, branchId);
  }
}
