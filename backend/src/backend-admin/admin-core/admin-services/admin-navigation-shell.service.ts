// RESPONSIBILITY: Tenant-scoped navigation shell query/command service (branches & header notifications) extracted from controller (Rule 7, 75).
// FLOW: AdminNavigationShellController -> AdminNavigationShellService -> DataSource (branches, admin_branch_settings, admin_notifications)

import { randomUUID } from 'node:crypto';

import {
  BadRequestException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PortalEntitlementSnapshot } from '@/core/feature-governance/core-feature-entitlement.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class AdminNavigationShellService {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource: DataSource | undefined,
    @Optional() @Inject(CoreFeatureEntitlementService) private readonly entitlements?: CoreFeatureEntitlementService,
  ) {}

  private assertDb(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new ServiceUnavailableException('Database unavailable');
    }
    return this.dataSource;
  }

  private normalizeUuid(value?: string): string | null {
    const trimmed = value?.trim().toLowerCase();
    return trimmed && UUID_RE.test(trimmed) ? trimmed : null;
  }

  async listBranches(libraryId?: string, tenantContext?: AdminTenantContext, branchId?: string): Promise<ApiSuccess<unknown[]>> {
    const ds = this.assertDb();
    const validLibraryId = this.normalizeUuid(libraryId);
    if (!validLibraryId) {
      return { success: true, message: 'ADMIN.NAVIGATION_BRANCHES_LISTED', data: [], requestId: randomUUID(), statusCode: HttpStatus.OK };
    }
    const validBranchId = this.normalizeUuid(resolveAuthorizedBranchId(tenantContext, branchId));
    const rows = (await ds.query(
      `SELECT b.id::text AS id,
              b.id::text AS branch_id,
              b.name,
              b.code,
              b.city,
              CASE
                WHEN abs.status IS NOT NULL THEN abs.status::text
                WHEN lower(b.status) = 'active' THEN 'ACTIVE'
                ELSE 'INACTIVE'
              END AS status
         FROM public.branches b
         LEFT JOIN public.admin_branch_settings abs
           ON abs.branch_id = b.id AND abs.library_id = b.library_id AND abs.deleted_at IS NULL
        WHERE b.library_id = $1::uuid AND ($2::uuid IS NULL OR b.id = $2::uuid) AND b.deleted_at IS NULL
        ORDER BY b.created_at ASC, b.id ASC
        LIMIT 100`,
      [validLibraryId, validBranchId],
    )) as Array<Record<string, unknown>>;

    return {
      success: true,
      message: 'ADMIN.NAVIGATION_BRANCHES_LISTED',
      data: rows.map((r, idx) => ({
        id: r.id, branchId: r.branch_id, name: r.name, code: r.code, city: r.city, status: r.status, isMain: idx === 0,
      })),
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  async listNotifications(libraryId?: string, tenantContext?: AdminTenantContext, branchId?: string): Promise<ApiSuccess<unknown[]>> {
    const ds = this.assertDb();
    const validLibraryId = this.normalizeUuid(libraryId);
    if (!validLibraryId) {
      return { success: true, message: 'ADMIN.NAVIGATION_NOTIFICATIONS_LISTED', data: [], requestId: randomUUID(), statusCode: HttpStatus.OK };
    }
    const validBranchId = this.normalizeUuid(resolveAuthorizedBranchId(tenantContext, branchId));
    const rows = (await ds.query(
      `SELECT n.id::text AS id,
              n.title,
              n.message,
              n.category,
              n.priority::text AS priority,
              n.is_read,
              n.created_at,
              COALESCE(b.name, 'All Branches') AS branch_name
         FROM public.admin_notifications n
         LEFT JOIN public.branches b
           ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
        WHERE n.library_id = $1::uuid AND ($2::uuid IS NULL OR n.branch_id = $2::uuid) AND n.deleted_at IS NULL
        ORDER BY n.created_at DESC, n.id DESC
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
          : String(r.priority ?? '').toUpperCase() === 'MEDIUM' ? 'medium' : 'info',
        read: Boolean(r.is_read),
        branch: String(r.branch_name ?? 'All Branches'),
      })),
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  async markAllNotificationsRead(libraryId?: string, tenantContext?: AdminTenantContext, branchId?: string): Promise<ApiSuccess<{ updatedCount: number }>> {
    const ds = this.assertDb();
    const validLibraryId = this.normalizeUuid(libraryId);
    if (!validLibraryId) {
      return { success: true, message: 'ADMIN.NAVIGATION_NOTIFICATIONS_MARKED_READ', data: { updatedCount: 0 }, requestId: randomUUID(), statusCode: HttpStatus.OK };
    }
    const validBranchId = this.normalizeUuid(resolveAuthorizedBranchId(tenantContext, branchId));
    const rows = (await ds.query(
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

  async markNotificationRead(libraryId?: string, tenantContext?: AdminTenantContext, id?: string): Promise<ApiSuccess<{ id: string }>> {
    const ds = this.assertDb();
    const validId = this.normalizeUuid(id);
    if (!validId) throw new BadRequestException('Invalid notification id');
    const validLibraryId = this.normalizeUuid(libraryId);
    if (validLibraryId) {
      const validBranchId = this.normalizeUuid(resolveAuthorizedBranchId(tenantContext));
      const rows = (await ds.query(
        `UPDATE public.admin_notifications
            SET is_read = true, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
          WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
          RETURNING id::text AS id`,
        [validLibraryId, validId, validBranchId],
      )) as Array<{ id: string }>;
      if (!Array.isArray(rows) || rows.length === 0) throw new NotFoundException('Notification not found');
    }
    return {
      success: true,
      message: 'ADMIN.NAVIGATION_NOTIFICATION_MARKED_READ',
      data: { id: validId },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  async getEntitlements(
    libraryId?: string,
    tenantContext?: AdminTenantContext,
    branchId?: string,
  ): Promise<ApiSuccess<Omit<PortalEntitlementSnapshot, 'libraryId' | 'branchId'>>> {
    const validLibraryId = this.normalizeUuid(libraryId);
    if (!validLibraryId) {
      throw new UnauthorizedException('AUTH.TENANT_CONTEXT.MISSING');
    }
    if (!this.entitlements) {
      throw new ServiceUnavailableException('FEATURE.ENTITLEMENT.UNAVAILABLE');
    }
    const validBranchId = this.normalizeUuid(resolveAuthorizedBranchId(tenantContext, branchId));
    const snapshot = await this.entitlements.getPortalSnapshot({
      libraryId: validLibraryId,
      portal: 'ADMIN',
      branchId: validBranchId,
    });
    return {
      success: true,
      message: 'ADMIN.NAVIGATION_ENTITLEMENTS_LOADED',
      data: {
        portal: snapshot.portal,
        planTier: snapshot.planTier,
        subscriptionStatus: snapshot.subscriptionStatus,
        subscriptionExpired: snapshot.subscriptionExpired,
        isBillingRecoveryOnly: snapshot.isBillingRecoveryOnly,
        isGracePeriod: snapshot.isGracePeriod,
        enabledKeys: snapshot.enabledKeys,
        lockedKeys: snapshot.lockedKeys,
        hiddenKeys: snapshot.hiddenKeys,
        decisions: snapshot.decisions,
        resolvedAt: snapshot.resolvedAt,
      },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }
}
