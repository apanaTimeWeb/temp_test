// RESPONSIBILITY: Manager navigation shell controller serving header notifications and active manager profile without cross-submodule HTTP coupling.
// FLOW: HTTP request -> ManagerNavigationController -> DataSource (public.admin_notifications, public.branches, public.users) -> ApiSuccess

import { randomUUID } from 'node:crypto';

import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Optional,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  ServiceUnavailableException,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@ApiTags('Manager Navigation - Shell')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/navigation')
export class ManagerNavigationController {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
  ) {}

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ServiceUnavailableException('Database unavailable');
    }
    return this.dataSource;
  }

  private normalizeUuid(value: string | undefined): string | null {
    const trimmed = value?.trim().toLowerCase();
    return trimmed && UUID_RE.test(trimmed) ? trimmed : null;
  }

  @Get('notifications')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List header notifications scoped to the active manager library' })
  @ApiQuery({ name: 'branchId', required: false })
  async listNotifications(
    @ManagerTenantId() libraryId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<unknown[]>> {
    const ds = this.assertDb();
    const validLibraryId = this.normalizeUuid(libraryId);
    if (!validLibraryId) {
      return {
        success: true,
        message: 'MANAGER.NAVIGATION_NOTIFICATIONS_LISTED',
        data: [],
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    }

    const validBranchId = this.normalizeUuid(branchId);
    const rows = (await ds.query(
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
        WHERE n.library_id = $1::uuid
          AND ($2::uuid IS NULL OR n.branch_id = $2::uuid)
          AND n.deleted_at IS NULL
        ORDER BY n.created_at DESC
        LIMIT 20`,
      [validLibraryId, validBranchId],
    )) as Array<Record<string, unknown>>;

    return {
      success: true,
      message: 'MANAGER.NAVIGATION_NOTIFICATIONS_LISTED',
      data: rows.map((r) => ({
        id: String(r.id ?? ''),
        title: String(r.title ?? ''),
        message: String(r.message ?? ''),
        description: String(r.message ?? ''),
        createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at ?? ''),
        category: String(r.category ?? 'General'),
        priority: String(r.priority ?? 'info').toLowerCase(),
        isRead: Boolean(r.is_read),
        read: Boolean(r.is_read),
        branchName: String(r.branch_name ?? 'All Branches'),
        branch: String(r.branch_name ?? 'All Branches'),
      })),
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch('notifications/:id/read')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark a header notification as read' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async markNotificationRead(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    const ds = this.assertDb();
    const validLibraryId = this.normalizeUuid(libraryId);
    const validId = this.normalizeUuid(id);
    if (validLibraryId && validId) {
      await ds.query(
        `UPDATE public.admin_notifications
            SET is_read = true,
                read_at = COALESCE(read_at, CURRENT_TIMESTAMP),
                updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid
            AND id = $2::uuid
            AND deleted_at IS NULL`,
        [validLibraryId, validId],
      );
    }

    return {
      success: true,
      message: 'MANAGER.NAVIGATION_NOTIFICATION_MARKED_READ',
      data: { id: validId ?? '' },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('notifications/clear-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mark all header notifications as read for the active library' })
  @ApiQuery({ name: 'branchId', required: false })
  async markAllNotificationsRead(
    @ManagerTenantId() libraryId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<{ cleared: boolean; updatedCount: number }>> {
    const ds = this.assertDb();
    const validLibraryId = this.normalizeUuid(libraryId);
    if (!validLibraryId) {
      return {
        success: true,
        message: 'MANAGER.NAVIGATION_NOTIFICATIONS_CLEARED',
        data: { cleared: true, updatedCount: 0 },
        requestId: randomUUID(),
        statusCode: HttpStatus.OK,
      };
    }

    const validBranchId = this.normalizeUuid(branchId);
    const rowsRaw = await ds.query(
      `UPDATE public.admin_notifications
          SET is_read = true,
              read_at = COALESCE(read_at, CURRENT_TIMESTAMP),
              updated_at = CURRENT_TIMESTAMP
        WHERE library_id = $1::uuid
          AND ($2::uuid IS NULL OR branch_id = $2::uuid)
          AND is_read = false
          AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [validLibraryId, validBranchId],
    );
    const rows = (Array.isArray(rowsRaw[0]) ? rowsRaw[0] : rowsRaw) as Array<{ id: string }>;

    return {
      success: true,
      message: 'MANAGER.NAVIGATION_NOTIFICATIONS_CLEARED',
      data: { cleared: true, updatedCount: rows.length },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  @Get('profile')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get authenticated manager header profile and active branch label' })
  async getHeaderProfile(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: { user?: { actorId?: string; sub?: string; branchId?: string } },
  ): Promise<ApiSuccess<{ userName: string; userEmail: string; branchLabel: string; tenantId: string; branchId: string | null; userId: string }>> {
    const ds = this.assertDb();
    const validLibraryId = this.normalizeUuid(libraryId) ?? '';
    const validUserId = this.normalizeUuid(req.user?.actorId ?? req.user?.sub) ?? '';
    const validBranchId = this.normalizeUuid(req.user?.branchId);

    const rows = validUserId && validLibraryId
      ? ((await ds.query(
          `SELECT u.display_name,
                  u.email,
                  COALESCE(
                    (SELECT b.name FROM public.branches b WHERE b.library_id = $2::uuid AND ($3::uuid IS NULL OR b.id = $3::uuid) AND b.deleted_at IS NULL ORDER BY b.created_at ASC LIMIT 1),
                    (SELECT l.name FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1),
                    ''
                  ) AS branch_label
             FROM public.users u
            WHERE u.id = $1::uuid AND u.deleted_at IS NULL
            LIMIT 1`,
          [validUserId, validLibraryId, validBranchId],
        )) as Array<{ display_name: string | null; email: string | null; branch_label: string | null }>)
      : [];

    const row = rows[0];
    return {
      success: true,
      message: 'MANAGER.NAVIGATION_PROFILE_LOADED',
      data: {
        userName: row?.display_name ?? '',
        userEmail: row?.email ?? '',
        branchLabel: row?.branch_label ?? '',
        tenantId: validLibraryId || 'active-tenant',
        branchId: validBranchId,
        userId: validUserId || 'active-manager',
      },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }
}
