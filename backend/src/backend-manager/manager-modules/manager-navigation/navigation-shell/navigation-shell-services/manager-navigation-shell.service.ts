// RESPONSIBILITY: Tenant- and branch-scoped service for manager navigation notifications and header profile.
// FLOW: ManagerNavigationShellController -> ManagerNavigationShellService -> PostgreSQL (admin_notifications, branches, libraries, users)

import { randomUUID } from 'node:crypto';

import {
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

import type { DataSource } from 'typeorm';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PortalEntitlementSnapshot } from '@/core/feature-governance/core-feature-entitlement.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ManagerNavigationNotificationItem {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly description: string;
  readonly createdAt: string;
  readonly category: string;
  readonly priority: string;
  readonly isRead: boolean;
  readonly read: boolean;
  readonly branchName: string;
  readonly branch: string;
}

export interface ManagerNavigationProfileData {
  readonly userName: string;
  readonly userEmail: string;
  readonly branchLabel: string;
  readonly tenantId: string;
  readonly branchId: string | null;
  readonly userId: string;
}

/** Handles header notifications and profile queries for `backend-manager` without fake fallback identities. */
@Injectable()
export class ManagerNavigationShellService {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource: DataSource | undefined,
    @Optional()
    @Inject(CoreFeatureEntitlementService)
    private readonly entitlements?: CoreFeatureEntitlementService,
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

  private assertTenantUuid(value: string | undefined): string {
    const valid = this.normalizeUuid(value);
    if (!valid) throw new UnauthorizedException('AUTH.TENANT_CONTEXT.MISSING');
    return valid;
  }

  private assertActorUuid(value: string | undefined): string {
    const valid = this.normalizeUuid(value);
    if (!valid) throw new UnauthorizedException('AUTH.ACTOR_CONTEXT.MISSING');
    return valid;
  }

  async listNotifications(
    libraryId: string | undefined,
    branchId: string | undefined,
    requestId?: string,
  ): Promise<ApiSuccess<ManagerNavigationNotificationItem[]>> {
    const ds = this.assertDb();
    const validLibraryId = this.assertTenantUuid(libraryId);
    const validBranchId = this.normalizeUuid(branchId);

    const rows = (await ds.query(
      `SELECT n.id::text AS id, n.title, n.message, n.category, n.priority, n.is_read, n.created_at,
              COALESCE(b.name, 'All Branches') AS branch_name
         FROM public.admin_notifications n
         LEFT JOIN public.branches b
           ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
        WHERE n.library_id = $1::uuid
          AND ($2::uuid IS NULL OR n.branch_id = $2::uuid)
          AND n.deleted_at IS NULL
        ORDER BY n.created_at DESC, n.id DESC
        LIMIT 20`,
      [validLibraryId, validBranchId],
    )) as Array<Record<string, unknown>>;

    return {
      success: true,
      message: 'MANAGER.NAVIGATION.NOTIFICATIONS_LISTED',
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
      requestId: requestId?.trim() || randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  async markNotificationRead(
    libraryId: string | undefined,
    id: string,
    branchId: string | undefined,
    requestId?: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    const ds = this.assertDb();
    const validLibraryId = this.assertTenantUuid(libraryId);
    const validId = this.normalizeUuid(id);
    if (!validId) throw new NotFoundException('MANAGER.NAVIGATION.NOTIFICATION_NOT_FOUND');
    const validBranchId = this.normalizeUuid(branchId);

    const rowsRaw = await ds.query(
      `UPDATE public.admin_notifications
          SET is_read = true, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid
          AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [validLibraryId, validId, validBranchId],
    );
    const rows = (Array.isArray(rowsRaw) && Array.isArray(rowsRaw[0]) ? rowsRaw[0] : Array.isArray(rowsRaw) ? rowsRaw : []) as Array<{ id: string }>;
    if (!rows[0]) throw new NotFoundException('MANAGER.NAVIGATION.NOTIFICATION_NOT_FOUND');

    return {
      success: true,
      message: 'MANAGER.NAVIGATION.NOTIFICATION_MARKED_READ',
      data: { id: rows[0].id },
      requestId: requestId?.trim() || randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  async markAllNotificationsRead(
    libraryId: string | undefined,
    branchId: string | undefined,
    requestId?: string,
  ): Promise<ApiSuccess<{ cleared: boolean; updatedCount: number }>> {
    const ds = this.assertDb();
    const validLibraryId = this.assertTenantUuid(libraryId);
    const validBranchId = this.normalizeUuid(branchId);

    const rowsRaw = await ds.query(
      `UPDATE public.admin_notifications
          SET is_read = true, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid
          AND ($2::uuid IS NULL OR branch_id = $2::uuid)
          AND is_read = false
          AND deleted_at IS NULL
        RETURNING id::text AS id`,
      [validLibraryId, validBranchId],
    );
    const rows = (Array.isArray(rowsRaw) && Array.isArray(rowsRaw[0]) ? rowsRaw[0] : Array.isArray(rowsRaw) ? rowsRaw : []) as Array<{ id: string }>;

    return {
      success: true,
      message: 'MANAGER.NAVIGATION.NOTIFICATIONS_CLEARED',
      data: { cleared: true, updatedCount: rows.length },
      requestId: requestId?.trim() || randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  async getHeaderProfile(
    libraryId: string | undefined,
    actorId: string | undefined,
    branchId: string | undefined,
    requestId?: string,
  ): Promise<ApiSuccess<ManagerNavigationProfileData>> {
    const ds = this.assertDb();
    const validLibraryId = this.assertTenantUuid(libraryId);
    const validUserId = this.assertActorUuid(actorId);
    const validBranchId = this.normalizeUuid(branchId);

    const rows = (await ds.query(
      `SELECT u.display_name, u.email,
              COALESCE(
                (SELECT b.name FROM public.branches b WHERE b.library_id = $2::uuid AND ($3::uuid IS NULL OR b.id = $3::uuid) AND b.deleted_at IS NULL ORDER BY b.created_at ASC, b.id ASC LIMIT 1),
                (SELECT l.name FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1),
                ''
              ) AS branch_label
         FROM public.users u
        WHERE u.id = $1::uuid AND u.deleted_at IS NULL
        LIMIT 1`,
      [validUserId, validLibraryId, validBranchId],
    )) as Array<{ display_name: string | null; email: string | null; branch_label: string | null }>;

    const row = rows[0];
    if (!row) throw new NotFoundException('MANAGER.NAVIGATION.PROFILE_NOT_FOUND');
    return {
      success: true,
      message: 'MANAGER.NAVIGATION.PROFILE_LOADED',
      data: {
        userName: row.display_name ?? '',
        userEmail: row.email ?? '',
        branchLabel: row.branch_label ?? '',
        tenantId: validLibraryId,
        branchId: validBranchId,
        userId: validUserId,
      },
      requestId: requestId?.trim() || randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  async getEntitlements(
    libraryId: string | undefined,
    branchId: string | undefined,
    requestId?: string,
  ): Promise<ApiSuccess<Omit<PortalEntitlementSnapshot, 'libraryId' | 'branchId'>>> {
    const validLibraryId = this.assertTenantUuid(libraryId);
    if (!this.entitlements) {
      throw new ServiceUnavailableException('FEATURE.ENTITLEMENT.UNAVAILABLE');
    }
    const validBranchId = this.normalizeUuid(branchId);
    const snapshot = await this.entitlements.getPortalSnapshot({
      libraryId: validLibraryId,
      portal: 'MANAGER',
      branchId: validBranchId,
    });
    return {
      success: true,
      message: 'MANAGER.NAVIGATION.ENTITLEMENTS_LOADED',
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
      requestId: requestId?.trim() || randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }
}
