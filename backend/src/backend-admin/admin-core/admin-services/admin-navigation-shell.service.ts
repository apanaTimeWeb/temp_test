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
import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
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
                WHEN abs.status IS NOT NULL THEN UPPER(abs.status::text)
                WHEN LOWER(b.status) = 'active' THEN 'ACTIVE'
                WHEN LOWER(b.status) = 'suspended' THEN 'SUSPENDED'
                WHEN LOWER(b.status) = 'deactivated' THEN 'DEACTIVATED'
                WHEN LOWER(b.status) = 'closed' THEN 'CLOSED'
                ELSE 'INACTIVE'
              END AS status
         FROM public.branches b
         LEFT JOIN public.admin_branch_settings abs
           ON abs.branch_id = b.id AND abs.library_id = b.library_id AND abs.deleted_at IS NULL
        WHERE b.library_id = $1::uuid AND ($2::uuid IS NULL OR b.id = $2::uuid) AND b.deleted_at IS NULL
        ORDER BY b.created_at ASC, b.id ASC
        LIMIT 500`,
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
    const validUserId = this.normalizeUuid(tenantContext?.actorId);
    const adminRolePred = `COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb`;
    const userJoin = validUserId ? `LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $3::uuid` : '';
    const unreadPred = validUserId ? `nr.dismissed_at IS NULL AND COALESCE(nr.is_read, false) = false` : `n.is_read = false`;
    const isReadExpr = validUserId ? `COALESCE(nr.is_read, false) AS is_read` : `n.is_read`;
    const dismissedPred = validUserId ? `AND nr.dismissed_at IS NULL` : '';
    const params = validUserId ? [validLibraryId, validBranchId, validUserId] : [validLibraryId, validBranchId];

    const noticeJoin = validUserId
      ? `LEFT JOIN public.admin_notice_reads anr ON anr.notice_id = an.id AND anr.library_id = an.library_id AND anr.user_id = $3::uuid`
      : '';
    const noticeUnreadPred = validUserId ? `AND anr.id IS NULL` : '';
    const unreadRows = (await ds.query(
      `SELECT (
         (SELECT COUNT(*)::int FROM public.admin_notifications n ${userJoin}
           WHERE n.library_id = $1::uuid AND ($2::uuid IS NULL OR n.branch_id = $2::uuid OR n.branch_id IS NULL)
             AND ${unreadPred} AND n.deleted_at IS NULL AND ${adminRolePred})
         +
         (SELECT COUNT(*)::int FROM public.admin_notices an ${noticeJoin}
           WHERE an.library_id = $1::uuid AND ($2::uuid IS NULL OR an.branch_id = $2::uuid OR an.branch_id IS NULL)
             AND an.deleted_at IS NULL AND UPPER(COALESCE(an.status, 'PUBLISHED')) = 'PUBLISHED'
             AND (an.publish_at IS NULL OR an.publish_at <= NOW())
             AND COALESCE(an.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb
             AND (an.valid_till IS NULL OR an.valid_till >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)
             ${noticeUnreadPred})
       )::int AS total`,
      params,
    )) as Array<{ total?: number | string }>;
    const unreadCount = Number(unreadRows[0]?.total ?? 0);
    const rows = (await ds.query(
      `SELECT n.id::text AS id, n.title, n.message, n.category, n.priority::text AS priority, ${isReadExpr}, n.created_at,
              CASE WHEN n.branch_id IS NULL THEN 'All Branches' WHEN b.name IS NOT NULL THEN b.name ELSE 'Archived Branch' END AS branch_name
         FROM public.admin_notifications n ${userJoin}
         LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
        WHERE n.library_id = $1::uuid AND ($2::uuid IS NULL OR n.branch_id = $2::uuid OR n.branch_id IS NULL)
          ${dismissedPred} AND n.deleted_at IS NULL AND ${adminRolePred}
        ORDER BY n.created_at DESC, n.id DESC LIMIT 15`,
      params,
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
      meta: { total: unreadCount, page: 1, limit: 15, totalPages: Math.max(1, Math.ceil(unreadCount / 15)), hasNextPage: unreadCount > 15, hasPrevPage: false },
      requestId: randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  async markAllNotificationsRead(libraryId?: string, tenantContext?: AdminTenantContext, branchId?: string): Promise<ApiSuccess<{ updatedCount: number }>> {
    const ds = this.assertDb();
    const validLibraryId = this.normalizeUuid(libraryId);
    if (!validLibraryId) throw new UnauthorizedException('AUTH.TENANT_CONTEXT.MISSING');
    const validBranchId = this.normalizeUuid(resolveAuthorizedBranchId(tenantContext, branchId));
    const validUserId = this.normalizeUuid(tenantContext?.actorId);
    const rows = extractReturningRows(validUserId
      ? await ds.query(
          `INSERT INTO public.admin_notification_reads (library_id, notification_id, user_id, is_read, read_at, dismissed_at)
           SELECT n.library_id, n.id, $3::uuid, true, NOW(), NULL
             FROM public.admin_notifications n
             LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $3::uuid
            WHERE n.library_id = $1::uuid AND ($2::uuid IS NULL OR n.branch_id = $2::uuid OR n.branch_id IS NULL)
              AND n.deleted_at IS NULL AND nr.dismissed_at IS NULL AND COALESCE(nr.is_read, false) = false
              AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb
           ON CONFLICT (notification_id, user_id) DO UPDATE
              SET is_read = true, read_at = COALESCE(public.admin_notification_reads.read_at, NOW()), updated_at = NOW()
           RETURNING notification_id::text AS id`,
          [validLibraryId, validBranchId, validUserId],
        )
      : await ds.query(
          `UPDATE public.admin_notifications
              SET is_read = true, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
            WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid)
              AND is_read = false AND deleted_at IS NULL
              AND COALESCE(target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb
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
    if (!validLibraryId) throw new UnauthorizedException('AUTH.TENANT_CONTEXT.MISSING');
    const validBranchId = this.normalizeUuid(resolveAuthorizedBranchId(tenantContext));
    const validUserId = this.normalizeUuid(tenantContext?.actorId);
    const rows = extractReturningRows(validUserId
      ? await ds.query(
          `WITH target AS (
             SELECT n.id, n.library_id FROM public.admin_notifications n
              WHERE n.library_id = $1::uuid AND n.id = $2::uuid
                AND ($3::uuid IS NULL OR n.branch_id = $3::uuid OR n.branch_id IS NULL)
                AND n.deleted_at IS NULL AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb
           ), upserted AS (
             INSERT INTO public.admin_notification_reads (library_id, notification_id, user_id, is_read, read_at, dismissed_at)
             SELECT t.library_id, t.id, $4::uuid, true, NOW(), NULL FROM target t
             ON CONFLICT (notification_id, user_id) DO UPDATE
                SET is_read = true, read_at = COALESCE(public.admin_notification_reads.read_at, NOW()), updated_at = NOW()
             RETURNING notification_id::text AS id
           ) SELECT id FROM upserted`,
          [validLibraryId, validId, validBranchId, validUserId],
        )
      : await ds.query(
          `UPDATE public.admin_notifications
              SET is_read = true, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
            WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid)
              AND deleted_at IS NULL
              AND COALESCE(target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["ADMIN"]'::jsonb
            RETURNING id::text AS id`,
          [validLibraryId, validId, validBranchId],
        )) as Array<{ id: string }>;
    if (rows.length === 0) throw new NotFoundException('Notification not found');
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
