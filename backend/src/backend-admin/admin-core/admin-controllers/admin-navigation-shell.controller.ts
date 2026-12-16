// RESPONSIBILITY: Admin navigation shell branch lookup controller serving active tenant branches without cross-submodule coupling.
// FLOW: HTTP request -> AdminNavigationShellController -> DataSource (public.branches, public.admin_branch_settings) -> ApiSuccess

import { randomUUID } from 'node:crypto';

import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Optional,
  Param,
  Patch,
  Query,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';

import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import {
  AdminTenantId,
  AdminTenantScope,
  resolveAuthorizedBranchId,
  type AdminTenantContext,
} from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@ApiTags('Admin Navigation - Shell')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/navigation')
export class AdminNavigationShellController {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
  ) {}

  @Get('branches')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List branches scoped to the signed-in admin for the shell branch switcher' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  async listBranches(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<unknown[]>> {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ServiceUnavailableException('Database unavailable');
    }
    const validLibraryId = libraryId?.trim().toLowerCase();
    if (!validLibraryId || !UUID_RE.test(validLibraryId)) {
      return { success: true, message: 'ADMIN.NAVIGATION_BRANCHES_LISTED', data: [], requestId: randomUUID(), statusCode: HttpStatus.OK };
    }
    const scopedBranchId = resolveAuthorizedBranchId(tenantContext, branchId);
    const validBranchId = scopedBranchId && UUID_RE.test(scopedBranchId.trim()) ? scopedBranchId.trim().toLowerCase() : null;
    const rows = (await this.dataSource.query(
      `SELECT b.id::text AS id,
              b.id::text AS branch_id,
              b.name,
              b.code,
              b.city,
              CASE
                WHEN abs.status IS NOT NULL THEN abs.status
                WHEN lower(b.status) = 'active' THEN 'ACTIVE'
                ELSE 'INACTIVE'
              END AS status
         FROM public.branches b
         LEFT JOIN public.admin_branch_settings abs
           ON abs.branch_id = b.id AND abs.library_id = b.library_id AND abs.deleted_at IS NULL
        WHERE b.library_id = $1::uuid AND ($2::uuid IS NULL OR b.id = $2::uuid) AND b.deleted_at IS NULL
        ORDER BY b.created_at ASC
        LIMIT 100`,
      [validLibraryId, validBranchId],
    )) as Array<Record<string, unknown>>;

    return {
      success: true,
      message: 'ADMIN.NAVIGATION_BRANCHES_LISTED',
      data: rows.map((r, idx) => ({
        id: r.id,
        branchId: r.branch_id,
        name: r.name,
        code: r.code,
        city: r.city,
        status: r.status,
        isMain: idx === 0,
      })),
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  @Get('notifications')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List header notifications for the signed-in admin shell' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  async listNotifications(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<unknown[]>> {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ServiceUnavailableException('Database unavailable');
    }
    const validLibraryId = libraryId?.trim().toLowerCase();
    if (!validLibraryId || !UUID_RE.test(validLibraryId)) {
      return { success: true, message: 'ADMIN.NAVIGATION_NOTIFICATIONS_LISTED', data: [], requestId: randomUUID(), statusCode: HttpStatus.OK };
    }
    const scopedBranchId = resolveAuthorizedBranchId(tenantContext, branchId);
    const validBranchId = scopedBranchId && UUID_RE.test(scopedBranchId.trim()) ? scopedBranchId.trim().toLowerCase() : null;
    const rows = (await this.dataSource.query(
      `SELECT n.id::text AS id,
              n.title,
              n.message,
              n.category,
              n.priority,
              n.is_read,
              n.created_at,
              COALESCE(b.name, 'All Branches') AS branch_name
         FROM public.admin_notifications n
         LEFT JOIN public.branches b
           ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
        WHERE n.library_id = $1::uuid AND ($2::uuid IS NULL OR n.branch_id = $2::uuid) AND n.deleted_at IS NULL
        ORDER BY n.created_at DESC
        LIMIT 15`,
      [validLibraryId, validBranchId],
    )) as Array<Record<string, unknown>>;

    return {
      success: true,
      message: 'ADMIN.NAVIGATION_NOTIFICATIONS_LISTED',
      data: rows.map((r) => ({
        id: String(r.id ?? ''),
        title: String(r.title ?? ''),
        description: String(r.message ?? ''),
        time: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at ?? ''),
        category: String(r.category ?? 'General'),
        priority: ['HIGH', 'URGENT'].includes(String(r.priority ?? '').toUpperCase())
          ? 'high'
          : String(r.priority ?? '').toUpperCase() === 'MEDIUM'
            ? 'medium'
            : 'info',
        read: Boolean(r.is_read),
        branch: String(r.branch_name ?? 'All Branches'),
      })),
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  @Patch('notifications/mark-all-read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all header notifications as read' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  async markAllNotificationsRead(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<{ updatedCount: number }>> {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ServiceUnavailableException('Database unavailable');
    }
    const validLibraryId = libraryId?.trim().toLowerCase();
    if (!validLibraryId || !UUID_RE.test(validLibraryId)) {
      return { success: true, message: 'ADMIN.NAVIGATION_NOTIFICATIONS_MARKED_READ', data: { updatedCount: 0 }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    }
    const scopedBranchId = resolveAuthorizedBranchId(tenantContext, branchId);
    const validBranchId = scopedBranchId && UUID_RE.test(scopedBranchId.trim()) ? scopedBranchId.trim().toLowerCase() : null;
    const rows = (await this.dataSource.query(
      `UPDATE public.admin_notifications
       SET is_read = true, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND is_read = false AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [validLibraryId, validBranchId],
    )) as Array<{ id: string }>;

    return {
      success: true,
      message: 'ADMIN.NAVIGATION_NOTIFICATIONS_MARKED_READ',
      data: { updatedCount: rows.length },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  @Patch('notifications/:id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark one header notification as read' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  async markNotificationRead(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Param('id') id?: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ServiceUnavailableException('Database unavailable');
    }
    const validId = id?.trim().toLowerCase();
    if (!validId || !UUID_RE.test(validId)) {
      throw new BadRequestException('Invalid notification id');
    }
    const validLibraryId = libraryId?.trim().toLowerCase();
    if (validLibraryId && UUID_RE.test(validLibraryId)) {
      const scopedBranchId = resolveAuthorizedBranchId(tenantContext);
      const validBranchId = scopedBranchId && UUID_RE.test(scopedBranchId.trim()) ? scopedBranchId.trim().toLowerCase() : null;
      const rows = (await this.dataSource.query(
        `UPDATE public.admin_notifications
         SET is_read = true, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
         WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
         RETURNING id::text AS id`,
        [validLibraryId, validId, validBranchId],
      )) as Array<{ id: string }>;
      if (!Array.isArray(rows) || rows.length === 0) {
        throw new NotFoundException('Notification not found');
      }
    }
    return {
      success: true,
      message: 'ADMIN.NAVIGATION_NOTIFICATION_MARKED_READ',
      data: { id: validId },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }
}
