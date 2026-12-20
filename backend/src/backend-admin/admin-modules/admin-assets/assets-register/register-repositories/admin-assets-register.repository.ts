// RESPONSIBILITY: Facade repository delegating read and write concerns for public.admin_assets.
// FLOW: AdminAssetsRegisterService -> AdminAssetsRegisterRepository -> read/write repository modules

import { Injectable } from '@nestjs/common';

import {
  checkAssetBranchOwnership,
  checkAssetCodeExists,
  getAdminAssetById,
  getAdminAssetByIdForUpdate,
  getAdminAssetsKpis,
  getTenantTodayDate,
  listAdminAssets,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register-read.repository.js';
import {
  insertAdminAsset,
  insertAssetAuditLog,
  insertAssetOutboxEvent,
  softDeleteAdminAssetRow,
  updateAdminAssetAmcRow,
  updateAdminAssetRow,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register-write.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAssetDomain,
  AdminAssetsRegisterKpisDomain,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';
import type {
  AdminAssetAuditLogInput,
  AdminAssetCreateInput,
  AdminAssetListFilter,
  AdminAssetOutboxEventInput,
  AdminAssetUpdateAmcPatch,
  AdminAssetUpdatePatch,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-types/admin-assets-register.types.js';

/**
 * [Scope: TENANT_DB] Thin injectable repository facade for admin-assets-register.
 */
@Injectable()
export class AdminAssetsRegisterRepository {
  listAssets(manager: EntityManager, filter: AdminAssetListFilter): Promise<{ items: AdminAssetDomain[]; total: number }> {
    return listAdminAssets(manager, filter);
  }

  getKpis(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminAssetsRegisterKpisDomain> {
    return getAdminAssetsKpis(manager, libraryId, branchId);
  }

  getById(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminAssetDomain | null> {
    return getAdminAssetById(manager, libraryId, id, branchId);
  }

  getByIdForUpdate(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminAssetDomain | null> {
    return getAdminAssetByIdForUpdate(manager, libraryId, id, branchId);
  }

  branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    return checkAssetBranchOwnership(manager, libraryId, branchId);
  }

  assetCodeExists(manager: EntityManager, libraryId: string, assetCode: string): Promise<boolean> {
    return checkAssetCodeExists(manager, libraryId, assetCode);
  }

  getTenantToday(manager: EntityManager, libraryId: string): Promise<string> {
    return getTenantTodayDate(manager, libraryId);
  }

  createAsset(manager: EntityManager, input: AdminAssetCreateInput): Promise<AdminAssetDomain> {
    return insertAdminAsset(manager, input);
  }

  updateAsset(
    manager: EntityManager,
    libraryId: string,
    id: string,
    patch: AdminAssetUpdatePatch,
    branchId?: string,
  ): Promise<AdminAssetDomain | null> {
    return updateAdminAssetRow(manager, libraryId, id, patch, branchId);
  }

  updateAmc(
    manager: EntityManager,
    libraryId: string,
    id: string,
    patch: AdminAssetUpdateAmcPatch,
    branchId?: string,
  ): Promise<AdminAssetDomain | null> {
    return updateAdminAssetAmcRow(manager, libraryId, id, patch, branchId);
  }

  softDeleteAsset(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<{ id: string } | null> {
    return softDeleteAdminAssetRow(manager, libraryId, id, branchId);
  }

  insertAuditLog(manager: EntityManager, input: AdminAssetAuditLogInput): Promise<void> {
    return insertAssetAuditLog(manager, input);
  }

  insertOutboxEvent(manager: EntityManager, input: AdminAssetOutboxEventInput): Promise<void> {
    return insertAssetOutboxEvent(manager, input);
  }
}
