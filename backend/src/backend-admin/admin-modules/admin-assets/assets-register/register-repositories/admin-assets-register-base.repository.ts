// RESPONSIBILITY: Parameterized SQL repository for admin_assets CRUD, AMC updates, and KPI aggregation.
// FLOW: AdminAssetsRegisterRepository -> AdminAssetsRegisterRepositoryBase -> PostgreSQL (admin_assets, branches)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic repository with JSDoc within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { Injectable } from '@nestjs/common';

import { SQL_QUERY_1, SQL_QUERY_2, SQL_QUERY_3 } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register-base-sql.constants.js';
import {
  AdminAssetsRegisterConflictException,
  AdminAssetsRegisterNotFoundException,
  AdminAssetsRegisterValidationException,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-exceptions/admin-assets-register.exceptions.js';
import { type AdminAssetSqlRow, mapAdminAssetRowToDomain } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminAssetAmcStatus,
  AdminAssetCategory,
  AdminAssetDomain,
  AdminAssetsRegisterKpisDomain,
  AdminAssetStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';

interface KpisRow {
  total_assets: number;
  operational_count: number;
  maintenance_required_count: number;
  under_repair_count: number;
  disposed_count: number;
  active_amc_count: number;
  expired_amc_count: number;
  total_purchase_cost_minor: string;
  total_book_value_minor: string;
}

/**
 * [Scope: TENANT_DB] admin-assets-register-base.repository implementation.
 */
export abstract class AdminAssetsRegisterRepositoryBase {
  async listAssets(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    category?: string,
    status?: string,
    amcStatus?: string,
  ): Promise<AdminAssetDomain[]> {
    const params: unknown[] = [libraryId];
    let sql = SQL_QUERY_1;
    if (branchId) {
      params.push(branchId);
      sql += ` AND a.branch_id = $${params.length}::uuid`;
    }
    if (category) {
      params.push(category);
      sql += ` AND a.category = $${params.length}`;
    }
    if (status) {
      params.push(status);
      sql += ` AND a.status = $${params.length}`;
    }
    if (amcStatus) {
      params.push(amcStatus);
      sql += ` AND a.amc_status = $${params.length}`;
    }
    sql += ` ORDER BY a.created_at DESC`;
    const rows = (await manager.query(sql, params)) as AdminAssetSqlRow[];
    return rows.map(mapAdminAssetRowToDomain);
  }
  /**
   * @description Executes getKpis operation.
   * @returns Promise resolving to the operation result.
   */
  async getKpis(manager: EntityManager, libraryId: string, branchId?: string): Promise<AdminAssetsRegisterKpisDomain> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }
    const rows = (await manager.query(
      `SELECT
         COUNT(*)::int AS total_assets,
         COUNT(*) FILTER (WHERE status = 'OPERATIONAL')::int AS operational_count,
         COUNT(*) FILTER (WHERE status = 'MAINTENANCE_REQUIRED')::int AS maintenance_required_count,
         COUNT(*) FILTER (WHERE status = 'UNDER_REPAIR')::int AS under_repair_count,
         COUNT(*) FILTER (WHERE status = 'DISPOSED')::int AS disposed_count,
         COUNT(*) FILTER (WHERE amc_status = 'ACTIVE_AMC')::int AS active_amc_count,
         COUNT(*) FILTER (WHERE amc_status = 'EXPIRED_NO_AMC')::int AS expired_amc_count,
         COALESCE(SUM(purchase_cost_minor), 0)::text AS total_purchase_cost_minor,
         COALESCE(SUM(current_book_value_minor), 0)::text AS total_book_value_minor
       FROM public.admin_assets
      WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}`,
      params,
    )) as KpisRow[];
    const row = rows[0] ?? {
      total_assets: 0,
      operational_count: 0,
      maintenance_required_count: 0,
      under_repair_count: 0,
      disposed_count: 0,
      active_amc_count: 0,
      expired_amc_count: 0,
      total_purchase_cost_minor: '0',
      total_book_value_minor: '0',
    };
    return {
      totalAssets: row.total_assets,
      operationalCount: row.operational_count,
      maintenanceRequiredCount: row.maintenance_required_count,
      underRepairCount: row.under_repair_count,
      disposedCount: row.disposed_count,
      activeAmcCount: row.active_amc_count,
      expiredAmcCount: row.expired_amc_count,
      totalPurchaseCostMinor: row.total_purchase_cost_minor,
      totalBookValueMinor: row.total_book_value_minor,
      currency: 'INR',
    };
  }
  /**
   * @description Executes getById operation.
   * @returns Promise resolving to the operation result.
   */
  async getById(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminAssetDomain> {
    const rows = (await manager.query(
      SQL_QUERY_2,
      [libraryId, id, branchId ?? null],
    )) as AdminAssetSqlRow[];
    if (rows.length === 0) throw new AdminAssetsRegisterNotFoundException();
    return mapAdminAssetRowToDomain(rows[0]!);
  }
  async createAsset(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      assetCode: string;
      name: string;
      category: AdminAssetCategory;
      locationWithinBranch: string | null;
      purchaseDate: string | null;
      purchaseCostMinor: string;
      currentBookValueMinor: string;
      currency: string;
      vendorName: string | null;
      vendorContact: string | null;
      warrantyExpiryDate: string | null;
      amcStatus: AdminAssetAmcStatus;
      amcVendorName: string | null;
      amcVendorContact: string | null;
      amcExpiryDate: string | null;
      lastServiceDate: string | null;
      nextScheduledServiceDate: string | null;
      status: AdminAssetStatus;
      serialNumber: string | null;
      notes: string | null;
    },
  ): Promise<AdminAssetDomain> {
    const branchCheck = (await manager.query(
      `SELECT id FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`,
      [input.branchId, input.libraryId],
    )) as Array<{ id: string }>;
    if (branchCheck.length === 0) {
      throw new AdminAssetsRegisterValidationException('Referenced branchId does not exist for this gym');
    }
    const dupCheck = (await manager.query(
      `SELECT id FROM public.admin_assets WHERE library_id = $1::uuid AND LOWER(asset_code) = LOWER($2) AND deleted_at IS NULL`,
      [input.libraryId, input.assetCode],
    )) as Array<{ id: string }>;
    if (dupCheck.length > 0) {
      throw new AdminAssetsRegisterConflictException('Asset code already exists for this gym');
    }
    const rows = (await manager.query(
      SQL_QUERY_3,
      [
        input.libraryId,
        input.branchId,
        input.assetCode,
        input.name,
        input.category,
        input.locationWithinBranch,
        input.purchaseDate,
        input.purchaseCostMinor,
        input.currentBookValueMinor,
        input.currency,
        input.vendorName,
        input.vendorContact,
        input.warrantyExpiryDate,
        input.amcStatus,
        input.amcVendorName,
        input.amcVendorContact,
        input.amcExpiryDate,
        input.lastServiceDate,
        input.nextScheduledServiceDate,
        input.status,
        input.serialNumber,
        input.notes,
      ],
    )) as AdminAssetSqlRow[];
    return mapAdminAssetRowToDomain(rows[0]!);
  }
}