// RESPONSIBILITY: Tenant- and branch-scoped application service orchestrating navigation read/write repositories and entitlement snapshots (Rules 0G, 62, 75, 86).
// FLOW: Query/Command Controllers -> ManagerNavigationShellService -> Read/Write Repositories -> ApiSuccess

import { randomUUID } from 'node:crypto';

import { HttpStatus, Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_NAVIGATION_MESSAGES,
  MANAGER_NAVIGATION_NOTIFICATION_LIMIT,
  MANAGER_NAVIGATION_UUID_RE,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-constants/manager-navigation-shell.constants.js';
import {
  ManagerNavigationShellActorContextException,
  ManagerNavigationShellEntitlementUnavailableException,
  ManagerNavigationShellNotificationNotFoundException,
  ManagerNavigationShellProfileNotFoundException,
  ManagerNavigationShellTenantContextException,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-exceptions/manager-navigation-shell.exceptions.js';
import {
  mapNotificationDomainToDto,
  mapProfileDomainToDto,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-mappers/manager-navigation-shell.mapper.js';
import { ManagerNavigationShellReadRepository } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-repositories/manager-navigation-shell-read.repository.js';
import { ManagerNavigationShellWriteRepository } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-repositories/manager-navigation-shell-write.repository.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';
import { readScopedFile, resolveLibraryStorageDir } from '@/core/storage/core-local-file-storage.service.js';

import type { DataSource } from 'typeorm';
import type {
  ManagerNavigationNotificationItem,
  ManagerNavigationProfileData,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-dto/manager-navigation-shell.dto.js';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { PortalEntitlementSnapshot } from '@/core/feature-governance/core-feature-entitlement.types.js';

export type {
  ManagerNavigationNotificationItem,
  ManagerNavigationProfileData,
};

/** Handles header notifications, active profile metadata, and portal feature entitlements without fake fallback identities. */
@Injectable()
export class ManagerNavigationShellService {
  private readonly readRepo: ManagerNavigationShellReadRepository;
  private readonly writeRepo: ManagerNavigationShellWriteRepository;

  constructor(
    @Optional()
    @InjectDataSource()
    dataSource?: DataSource,
    @Optional()
    @Inject(CoreFeatureEntitlementService)
    private readonly entitlements?: CoreFeatureEntitlementService,
    @Optional()
    readRepo?: ManagerNavigationShellReadRepository,
    @Optional()
    writeRepo?: ManagerNavigationShellWriteRepository,
  ) {
    this.readRepo = readRepo ?? new ManagerNavigationShellReadRepository(dataSource);
    this.writeRepo = writeRepo ?? new ManagerNavigationShellWriteRepository(dataSource);
  }

  private normalizeUuid(value: string | undefined): string | null {
    const trimmed = value?.trim().toLowerCase();
    return trimmed && MANAGER_NAVIGATION_UUID_RE.test(trimmed) ? trimmed : null;
  }

  private assertTenantUuid(value: string | undefined): string {
    const valid = this.normalizeUuid(value);
    if (!valid) throw new ManagerNavigationShellTenantContextException();
    return valid;
  }

  private assertActorUuid(value: string | undefined): string {
    const valid = this.normalizeUuid(value);
    if (!valid) throw new ManagerNavigationShellActorContextException();
    return valid;
  }

  /** Lists scoped header notifications for the verified manager actor. */
  async listNotifications(
    libraryId: string | undefined,
    branchId: string | undefined,
    requestId?: string,
    actorId?: string,
  ): Promise<ApiSuccess<ManagerNavigationNotificationItem[]>> {
    const validLibraryId = this.assertTenantUuid(libraryId);
    const validBranchId = this.normalizeUuid(branchId);
    const validUserId = this.assertActorUuid(actorId);
    const items = await this.readRepo.findNotifications(validLibraryId, validBranchId, validUserId);
    const unreadCount = await this.readRepo.countUnreadNotifications(validLibraryId, validBranchId, validUserId);
    return {
      success: true,
      message: MANAGER_NAVIGATION_MESSAGES.NOTIFICATIONS_LISTED,
      data: items.map(mapNotificationDomainToDto),
      meta: {
        total: unreadCount,
        page: 1,
        limit: MANAGER_NAVIGATION_NOTIFICATION_LIMIT,
        totalPages: Math.max(1, Math.ceil(unreadCount / MANAGER_NAVIGATION_NOTIFICATION_LIMIT)),
        hasNextPage: unreadCount > MANAGER_NAVIGATION_NOTIFICATION_LIMIT,
        hasPrevPage: false,
      },
      requestId: requestId?.trim() || randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  /** Marks one scoped header notification as read, throwing 404 if missing/dismissed/out of scope. */
  async markNotificationRead(
    libraryId: string | undefined,
    id: string,
    branchId: string | undefined,
    requestId?: string,
    actorId?: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    const validLibraryId = this.assertTenantUuid(libraryId);
    const validId = this.normalizeUuid(id);
    if (!validId) throw new ManagerNavigationShellNotificationNotFoundException();
    const validBranchId = this.normalizeUuid(branchId);
    const validUserId = this.assertActorUuid(actorId);
    const updatedId = await this.writeRepo.markNotificationRead(validLibraryId, validId, validBranchId, validUserId);
    if (!updatedId) throw new ManagerNavigationShellNotificationNotFoundException();
    return {
      success: true,
      message: MANAGER_NAVIGATION_MESSAGES.NOTIFICATION_MARKED_READ,
      data: { id: updatedId },
      requestId: requestId?.trim() || randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  /** Marks all unread header notifications in scope as read for the verified manager actor. */
  async markAllNotificationsRead(
    libraryId: string | undefined,
    branchId: string | undefined,
    requestId?: string,
    actorId?: string,
  ): Promise<ApiSuccess<{ cleared: boolean; updatedCount: number }>> {
    const validLibraryId = this.assertTenantUuid(libraryId);
    const validBranchId = this.normalizeUuid(branchId);
    const validUserId = this.assertActorUuid(actorId);
    const updatedCount = await this.writeRepo.markAllNotificationsRead(validLibraryId, validBranchId, validUserId);
    return {
      success: true,
      message: MANAGER_NAVIGATION_MESSAGES.NOTIFICATIONS_CLEARED,
      data: { cleared: true, updatedCount },
      requestId: requestId?.trim() || randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  /** Loads the active authenticated manager header profile verifying tenant/branch assignment and ACTIVE status. */
  async getHeaderProfile(
    libraryId: string | undefined,
    actorId: string | undefined,
    branchId: string | undefined,
    requestId?: string,
  ): Promise<ApiSuccess<ManagerNavigationProfileData>> {
    const validLibraryId = this.assertTenantUuid(libraryId);
    const validUserId = this.assertActorUuid(actorId);
    const validBranchId = this.normalizeUuid(branchId);
    const profile = await this.readRepo.findHeaderProfile(validLibraryId, validUserId, validBranchId);
    if (!profile) throw new ManagerNavigationShellProfileNotFoundException();
    return {
      success: true,
      message: MANAGER_NAVIGATION_MESSAGES.PROFILE_LOADED,
      data: mapProfileDomainToDto(profile),
      requestId: requestId?.trim() || randomUUID(),
      statusCode: HttpStatus.OK,
    };
  }

  /** Streams the authenticated manager's private staff profile photo bytes scoped to verified tenant/actor. */
  async getHeaderProfilePhoto(
    libraryId: string | undefined,
    actorId: string | undefined,
    branchId: string | undefined,
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    const validLibraryId = this.assertTenantUuid(libraryId);
    const validUserId = this.assertActorUuid(actorId);
    const validBranchId = this.normalizeUuid(branchId);
    const meta = await this.readRepo.findHeaderProfilePhoto(validLibraryId, validUserId, validBranchId);
    if (!meta) throw new ManagerNavigationShellProfileNotFoundException();
    const dir = resolveLibraryStorageDir(validLibraryId, 'staff/photos');
    try {
      const buffer = await readScopedFile(dir, meta.storageKey, { allowPdf: false });
      return { buffer, mimeType: meta.mimeType };
    } catch {
      throw new ManagerNavigationShellProfileNotFoundException();
    }
  }

  /** Resolves branch-scoped MANAGER portal entitlements without leaking internal libraryId/branchId fields. */
  async getEntitlements(
    libraryId: string | undefined,
    branchId: string | undefined,
    requestId?: string,
  ): Promise<ApiSuccess<Omit<PortalEntitlementSnapshot, 'libraryId' | 'branchId'>>> {
    const validLibraryId = this.assertTenantUuid(libraryId);
    if (!this.entitlements) {
      throw new ManagerNavigationShellEntitlementUnavailableException();
    }
    const validBranchId = this.normalizeUuid(branchId);
    const snapshot = await this.entitlements.getPortalSnapshot({
      libraryId: validLibraryId,
      portal: 'MANAGER',
      branchId: validBranchId,
    });
    return {
      success: true,
      message: MANAGER_NAVIGATION_MESSAGES.ENTITLEMENTS_LOADED,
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
